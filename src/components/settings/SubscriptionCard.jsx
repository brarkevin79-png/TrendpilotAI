import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { manageSubscription } from "@/lib/billing-fns";
import { getPlan } from "@/lib/plans";
import StatusPill, { formatDate } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";

export default function SubscriptionCard({ subscription, owner = false }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const plan = getPlan(subscription?.plan);
  const paid = plan.id !== "free";
  const cancelling = Boolean(subscription?.cancel_at_period_end);

  const change = useMutation({
    mutationFn: (action) => manageSubscription({ data: { action } }),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => setError(e?.message || "Could not update your subscription."),
  });

  const price = `CA$${subscription?.billing_cycle === "annual" ? plan.annual : plan.monthly} / ${
    subscription?.billing_cycle === "annual" ? "year" : "month"
  }`;

  if (owner) {
    return (
      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-[14px] font-semibold text-white">Subscription</h2>
            <p className="mt-1 text-[12px] text-slate-400">Owner access · nothing billed</p>
          </div>
          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[12px] font-medium text-emerald-300">
            Owner
          </span>
        </div>

        <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">
          This account owns the studio, so every feature and limit is unlocked and there is nothing to pay.
        </p>

        <div className="mt-3">
          <Button asChild size="sm" variant="ghost" className="rounded-lg text-slate-300 hover:bg-white/[0.06]">
            <Link to="/billing">View usage</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[14px] font-semibold text-white">Subscription</h2>
          <p className="mt-1 text-[12px] text-slate-400">
            {plan.name}
            {paid ? ` · ${price}` : " · Free forever"}
          </p>
        </div>
        <StatusPill value={subscription?.status || "active"} />
      </div>

      <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">
        {cancelling
          ? subscription?.current_period_end
            ? `Cancels on ${formatDate(subscription.current_period_end)}. You keep ${plan.name} access until then.`
            : `Cancellation scheduled. You keep ${plan.name} access until the paid period ends.`
          : subscription?.current_period_end
            ? `Active and renews ${formatDate(subscription?.current_period_end)}.`
            : "Active on the Free plan. No payment method on file."}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {paid && !cancelling && (
          <Button
            size="sm"
            variant="outline"
            disabled={change.isPending}
            onClick={() => change.mutate("cancel")}
            className="rounded-lg border-white/15 bg-transparent text-white hover:bg-white/[0.06]"
          >
            {change.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} Cancel subscription
          </Button>
        )}
        {paid && cancelling && (
          <Button
            size="sm"
            disabled={change.isPending}
            onClick={() => change.mutate("resume")}
            className="rounded-lg bg-white text-slate-900 hover:bg-white/90"
          >
            {change.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} Resume subscription
          </Button>
        )}
        <Button asChild size="sm" variant="ghost" className="rounded-lg text-slate-300 hover:bg-white/[0.06]">
          <Link to="/billing">{paid ? "Change plan" : "Upgrade plan"}</Link>
        </Button>
      </div>

      {error && <p className="mt-2 text-[11px] text-rose-300">{error}</p>}
    </section>
  );
}