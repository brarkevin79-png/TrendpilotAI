import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { requireUser } from "@/lib/auth-middleware";
import { ensureWorkspace, logEvent } from "@/lib/plan.server";
import { isOwner } from "@/lib/plans";
import { priceFor, stripeAppId, stripeRequest } from "@/lib/stripe.server";

const paidPlan = z.enum(["creator", "pro", "agency"]);

// Return URLs come from the platform's server-set origin header, never the request URL.
const appOrigin = () => {
  const origin = getRequest().headers.get("base44-api-url");
  if (!origin) throw new Error("Could not resolve the app URL for checkout.");
  return origin.replace(/\/$/, "");
};

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z.object({ plan: paidPlan, billing_cycle: z.enum(["monthly", "annual"]).default("monthly") }).parse(data),
  )
  .handler(async ({ data, context }) => {
    if (isOwner(context.user)) throw new Error("Your owner account already has everything unlocked.");
    const base44 = context.getBase44();
    const { subscription } = await ensureWorkspace(base44, context.user);

    if (subscription.provider_subscription_id && subscription.plan !== "free") {
      throw new Error("You already have a paid subscription. Change your plan from the plan cards instead.");
    }

    const price = priceFor(data.plan, data.billing_cycle);
    if (!price) throw new Error("That plan is not available.");

    const appId = stripeAppId();
    let customerId = subscription.provider_customer_id;

    if (!customerId) {
      const customerForm = new URLSearchParams();
      customerForm.set("email", context.user.email || "");
      if (context.user.full_name) customerForm.set("name", context.user.full_name);
      customerForm.set("metadata[user_id]", context.user.id);
      if (appId) customerForm.set("metadata[base44_app_id]", appId);
      const customer = await stripeRequest("/customers", customerForm);
      customerId = customer.id;
      await base44.entities.Subscription.update(subscription.id, {
        provider: "stripe",
        provider_customer_id: customerId,
      });
    }

    // A double click or a second tab must never open a second checkout: reuse the
    // session already open for this customer, plan and cycle.
    const open = await stripeRequest(
      `/checkout/sessions?customer=${encodeURIComponent(customerId)}&status=open&limit=10`,
    );
    const reusable = (open?.data || []).find(
      (s) =>
        s.url &&
        s.mode === "subscription" &&
        s.metadata?.plan === data.plan &&
        s.metadata?.billing_cycle === data.billing_cycle,
    );
    if (reusable) return { url: reusable.url };

    const origin = appOrigin();
    const form = new URLSearchParams();
    form.set("mode", "subscription");
    form.set("customer", customerId);
    form.set("line_items[0][price]", price);
    form.set("line_items[0][quantity]", "1");
    form.set("client_reference_id", context.user.id);
    form.set("success_url", `${origin}/billing`);
    form.set("cancel_url", `${origin}/billing`);
    form.set("metadata[user_id]", context.user.id);
    form.set("metadata[plan]", data.plan);
    form.set("metadata[billing_cycle]", data.billing_cycle);
    form.set("subscription_data[metadata][user_id]", context.user.id);
    form.set("subscription_data[metadata][plan]", data.plan);
    if (appId) {
      form.set("metadata[base44_app_id]", appId);
      form.set("subscription_data[metadata][base44_app_id]", appId);
    }

    const session = await stripeRequest("/checkout/sessions", form);
    await logEvent(base44, {
      action: "billing.checkout_started",
      target_type: "Subscription",
      target_id: subscription.id,
      detail: `${data.plan} (${data.billing_cycle})`,
    });
    return { url: session.url };
  });

export const manageSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        action: z.enum(["cancel", "resume", "switch", "downgrade"]),
        plan: paidPlan.optional(),
        billing_cycle: z.enum(["monthly", "annual"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    if (isOwner(context.user)) throw new Error("Your owner account already has everything unlocked.");
    const base44 = context.getBase44();
    const { subscription } = await ensureWorkspace(base44, context.user);
    const stripeId = subscription.provider_subscription_id;

    if (!stripeId) {
      if (data.action === "downgrade") {
        return base44.entities.Subscription.update(subscription.id, {
          plan: "free",
          status: "active",
          cancel_at_period_end: false,
          current_period_end: "",
        });
      }
      throw new Error("You do not have an active paid subscription yet.");
    }

    if (data.action === "switch") {
      if (!data.plan) throw new Error("Choose the plan you want to switch to.");
      const cycle = data.billing_cycle || subscription.billing_cycle || "monthly";
      const price = priceFor(data.plan, cycle);
      if (!price) throw new Error("That plan is not available.");

      const current = await stripeRequest(`/subscriptions/${stripeId}`);
      const itemId = current?.items?.data?.[0]?.id;
      if (!itemId) throw new Error("Could not read your current subscription.");

      const form = new URLSearchParams();
      form.set("items[0][id]", itemId);
      form.set("items[0][price]", price);
      form.set("proration_behavior", "create_prorations");
      await stripeRequest(`/subscriptions/${stripeId}`, form);

      const updated = await base44.entities.Subscription.update(subscription.id, {
        plan: data.plan,
        billing_cycle: cycle,
        status: "active",
        cancel_at_period_end: false,
      });
      await logEvent(base44, {
        action: "billing.plan_switched",
        target_type: "Subscription",
        target_id: subscription.id,
        detail: `${data.plan} (${cycle})`,
      });
      return updated;
    }

    const cancel = data.action === "cancel" || data.action === "downgrade";
    const form = new URLSearchParams();
    form.set("cancel_at_period_end", cancel ? "true" : "false");
    const stripeSub = await stripeRequest(`/subscriptions/${stripeId}`, form);

    const updated = await base44.entities.Subscription.update(subscription.id, {
      cancel_at_period_end: cancel,
      status: cancel ? subscription.status : "active",
    });
    await logEvent(base44, {
      action: cancel ? "billing.cancel_requested" : "billing.cancel_reversed",
      target_type: "Subscription",
      target_id: subscription.id,
      detail: data.action,
    });
    return { ...updated, period_end: stripeSub?.items?.data?.[0]?.current_period_end || stripeSub?.current_period_end || null };
  });