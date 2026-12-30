import { createFileRoute } from "@tanstack/react-router";

// Only a signature-verified Stripe event may change a paid plan. The server-only
// helpers are imported inside the handler so nothing from them reaches the browser.
export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const { verifyStripeSignature, planFromPrice } = await import("@/lib/stripe.server");

        const raw = await request.text();
        const valid = await verifyStripeSignature(raw, request.headers.get("stripe-signature"));
        if (!valid) return Response.json({ error: "Unauthorized" }, { status: 401 });

        const event = JSON.parse(raw);
        const type = event?.type;
        const subscription = event?.data?.object;

        if (
          ![
            "customer.subscription.created",
            "customer.subscription.updated",
            "customer.subscription.deleted",
          ].includes(type)
        ) {
          return Response.json({ received: true });
        }
        if (subscription?.metadata?.base44_test_checkout === "true") {
          return Response.json({ received: true });
        }

        const userId = subscription?.metadata?.user_id;
        if (!userId) return Response.json({ received: true, skipped: "no user" });

        const { pickSubscription } = await import("@/lib/plan.server");
        const service = context.getBase44().asServiceRole;
        const rows = await service.entities.Subscription.filter({ created_by_id: userId });
        const record = pickSubscription(rows);
        if (!record) return Response.json({ received: true, skipped: "no subscription record" });

        // Stripe retries events and does not guarantee order, so every customer's
        // stream of events is applied once and never rewound by a late, older event.
        const eventAt = Number(event?.created) || 0;
        if (record.provider_event_id && record.provider_event_id === event.id) {
          return Response.json({ received: true, skipped: "duplicate event" });
        }
        if (eventAt && record.provider_event_at && new Date(record.provider_event_at).getTime() > eventAt * 1000) {
          return Response.json({ received: true, skipped: "stale event" });
        }
        // Events for a subscription this account has since replaced must not
        // overwrite the current one (cancel, then subscribe again).
        if (record.provider_subscription_id && record.provider_subscription_id !== subscription.id) {
          return Response.json({ received: true, skipped: "superseded subscription" });
        }

        const stamp = {
          provider_event_id: event.id,
          provider_event_at: eventAt ? new Date(eventAt * 1000).toISOString() : "",
        };

        if (type === "customer.subscription.deleted") {
          await service.entities.Subscription.update(record.id, {
            ...stamp,
            plan: "free",
            status: "active",
            cancel_at_period_end: false,
            provider_subscription_id: "",
            current_period_end: "",
            notes: "Stripe subscription ended.",
          });
          return Response.json({ received: true });
        }

        const item = subscription.items?.data?.[0];
        const mapped = planFromPrice(item?.price?.id);
        const status = subscription.status;

        const patch = {
          ...stamp,
          provider: "stripe",
          provider_customer_id:
            typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id || "",
          provider_subscription_id: subscription.id,
          status: ["active", "trialing", "past_due", "canceled"].includes(status) ? status : "past_due",
          cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
        };
        if (mapped) {
          patch.plan = mapped.plan;
          patch.billing_cycle = mapped.billing_cycle;
        }

        const start = subscription.current_period_start || item?.current_period_start;
        const end = subscription.current_period_end || item?.current_period_end;
        if (start) patch.current_period_start = new Date(start * 1000).toISOString();
        if (end) patch.current_period_end = new Date(end * 1000).toISOString();

        await service.entities.Subscription.update(record.id, patch);
        return Response.json({ received: true });
      },
    },
  },
});