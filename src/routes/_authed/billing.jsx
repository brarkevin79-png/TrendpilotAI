import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, Loader2, Sparkles } from "lucide-react";
import { startCheckout, manageSubscription } from "@/lib/billing-fns";
import { workspaceQuery } from "@/lib/workspace";
import { PLANS, getPlan, limitText } from "@/lib/plans";
import PageHeader from "@/components/app/PageHeader";
import UsageMeter from "@/components/app/UsageMeter";
import StatusPill, { formatDate } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/billing")({
  component: BillingPage,
});

function BillingPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const [downgradeOpen, setDowngradeOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const subscription = workspace?.subscription;
  const owner = Boolean(workspace?.plan?.owner);
  const plan = owner ? { ...getPlan("free"), ...workspace.plan } : getPlan(subscription?.plan);
  const usage = workspace?.usage || {};
  const hasSubscription = Boolean(subscription?.provider_subscription_id);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const manage = async (action, extra = {}) => {
    setError("");
    setBusy(action);
    try {
      await manageSubscription({ data: { action, ...extra } });
      refresh();
    } catch (e) {
      setError(e?.message || "Could not update your subscription.");
    } finally {
      setBusy("");
    }
  };

  // Stripe Checkout must open as a top-level page; when the app is framed the tab
  // is opened before the request so the browser keeps the user's click.
  const goCheckout = async (planId, cycle) => {
    setError("");
    setBusy(planId);
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open("", "_blank") : null;
    if (isFramed && !tab) {
      setBusy("");
      setError("Allow popups to continue to checkout.");
      return;
    }
    if (tab) tab.opener = null;
    try {
      const { url } = await startCheckout({ data: { plan: planId, billing_cycle: cycle } });
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (e) {
      tab?.close();
      setError(e?.message || "Could not start checkout.");
    } finally {
      setBusy("");
    }
  };

  const onSelectPlan = (planId) => {
    if (planId === plan.id) return;
    if (planId === "free") {
      setDowngradeOpen(true);
      return;
    }
    const cycle = subscription?.billing_cycle || "monthly";
    if (hasSubscription) manage("switch", { plan: planId, billing_cycle: cycle });
    else goCheckout(planId, cycle);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing"
        title="Plan and usage"
        description="Usage is counted on the server every month, so limits apply everywhere in the app."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-slate-400">
            <CreditCard className="h-3.5 w-3.5" /> {owner ? "Owner access" : subscription?.billing_cycle === "annual" ? "Annual billing" : "Monthly billing"}
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <section className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-brand/[0.12] to-white/[0.02] p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">Current plan</p>
              <h2 className="mt-1 font-heading text-2xl font-semibold text-white">{plan.name}</h2>
              <p className="mt-0.5 text-[12px] text-slate-400">
                {owner
                  ? "Nothing billed · every feature unlocked"
                  : plan.monthly === 0
                    ? "Free forever"
                    : `CA$${subscription?.billing_cycle === "annual" ? plan.annual : plan.monthly} / ${subscription?.billing_cycle === "annual" ? "year" : "month"}`}
              </p>
            </div>
            <StatusPill value={subscription?.status || "active"} />
          </div>

          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            {subscription?.cancel_at_period_end
              ? `Your plan is set to cancel on ${formatDate(subscription?.current_period_end)}. You keep access until then.`
              : subscription?.current_period_end
                ? `Renews ${formatDate(subscription?.current_period_end)}.`
                : "No payment method on file."}
          </p>

          {!owner && (
          <div className="mt-4 flex flex-wrap gap-2">
            {plan.id === "free" ? (
              <Button
                onClick={() => onSelectPlan("creator")}
                disabled={busy === "creator"}
                className="btn-glow rounded-lg bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
              >
                {busy === "creator" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />} Upgrade plan
              </Button>
            ) : subscription?.cancel_at_period_end ? (
              <Button
                onClick={() => manage("resume")}
                disabled={busy === "resume"}
                className="rounded-lg bg-white text-slate-900 hover:bg-white/90"
              >
                {busy === "resume" && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Resume plan
              </Button>
            ) : (
              <Button
                onClick={() => manage("cancel")}
                disabled={busy === "cancel"}
                variant="outline"
                className="rounded-lg border-white/15 bg-transparent text-white hover:bg-white/[0.06]"
              >
                {busy === "cancel" && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Cancel at period end
              </Button>
            )}

            {plan.id !== "free" && (
              <Button
                onClick={() =>
                  manage("switch", {
                    plan: plan.id,
                    billing_cycle: subscription?.billing_cycle === "annual" ? "monthly" : "annual",
                  })
                }
                disabled={busy === "switch"}
                variant="ghost"
                className="rounded-lg text-slate-300 hover:bg-white/[0.06]"
              >
                {busy === "switch" && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Switch to{" "}
                {subscription?.billing_cycle === "annual" ? "monthly" : "annual"}
              </Button>
            )}
          </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
          <h2 className="font-heading text-[14px] font-semibold text-white">This month's usage</h2>
          <div className="mt-3 space-y-3">
            <UsageMeter label="Trend searches" used={usage.trend || 0} limit={plan.limits.trends} />
            <UsageMeter label="Ideas generated" used={usage.idea || 0} limit={plan.limits.ideas} />
            <UsageMeter label="Videos created" used={usage.video || 0} limit={plan.limits.videos} />
            <UsageMeter label="Scripts written" used={usage.script || 0} limit={null} hint="Unlimited within your plan" />
          </div>
          <p className="mt-3 text-[10.5px] text-slate-600">
            Connected accounts allowed: {limitText(plan.limits.accounts)} · Growth Coach: {plan.limits.growthCoach ? "included" : "not included"}
          </p>
        </section>
      </div>

      {owner ? (
        <section className="rounded-2xl border border-brand/30 bg-brand/[0.08] p-5">
          <h2 className="font-heading text-[14px] font-semibold text-white">Owner access</h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
            This account owns the studio, so every feature and limit is unlocked and nothing is billed. Plans and checkout
            stay hidden here.
          </p>
        </section>
      ) : (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => {
          const current = p.id === plan.id;
          return (
            <div
              key={p.id}
              className={`flex flex-col rounded-2xl border p-4 ${
                current ? "border-brand/40 bg-brand/[0.08]" : "border-white/[0.07] bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-[14px] font-semibold text-white">{p.name}</h3>
                {current && <span className="text-[10px] font-medium text-brand">Current</span>}
              </div>
              <p className="mt-1 font-heading text-xl font-semibold text-white">
                {p.monthly === 0 ? "CA$0" : `CA$${subscription?.billing_cycle === "annual" ? p.annual : p.monthly}`}
                <span className="ml-1 text-[10.5px] font-normal text-slate-500">
                  {p.monthly === 0 ? "" : subscription?.billing_cycle === "annual" ? "/yr" : "/mo"}
                </span>
              </p>
              <ul className="mt-3 flex-1 space-y-1.5">
                {p.features.slice(0, 4).map((f) => (
                  <li key={f} className="flex gap-1.5 text-[11px] leading-relaxed text-slate-400">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> {f}
                  </li>
                ))}
              </ul>
              <Button
                size="sm"
                disabled={current || Boolean(busy)}
                onClick={() => onSelectPlan(p.id)}
                className={`mt-3 rounded-lg font-medium ${
                  current
                    ? "bg-white/[0.05] text-slate-400"
                    : p.highlight
                      ? "bg-gradient-to-r from-[#EA580C] to-[#C2410C] text-white hover:brightness-110"
                      : "bg-white/[0.08] text-white hover:bg-white/[0.14]"
                }`}
              >
                {busy === p.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {current ? "Current plan" : p.monthly === 0 ? "Downgrade" : `Switch to ${p.name}`}
              </Button>
            </div>
          );
        })}
      </div>
      )}

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <h2 className="font-heading text-[14px] font-semibold text-white">Payment history</h2>
        <p className="mt-2 rounded-xl border border-dashed border-white/[0.1] px-4 py-6 text-center text-[11.5px] leading-relaxed text-slate-500">
          Payments, invoices and receipts are handled by Stripe and emailed to you after each charge. Upgrades and plan
          switches are prorated automatically, so you only pay the difference for the time you use.
        </p>
      </section>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-[12px] text-rose-200">{error}</p>
      )}

      <Dialog open={downgradeOpen} onOpenChange={setDowngradeOpen}>
        <DialogContent className="border-white/10 bg-[#0A0F22] text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Cancel your paid plan?</DialogTitle>
            <DialogDescription className="text-slate-400">
              {hasSubscription && subscription?.current_period_end
                ? `Billing stops now. You keep ${plan.name} access until ${formatDate(subscription.current_period_end)}, then move to Free limits.`
                : "You keep all your content, but usage limits drop to 5 trend searches, 3 ideas and 1 video per month."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDowngradeOpen(false)} className="text-slate-300 hover:bg-white/[0.06]">
              Keep my plan
            </Button>
            <Button
              onClick={() => {
                manage("downgrade");
                setDowngradeOpen(false);
              }}
              className="bg-white/[0.1] text-white hover:bg-white/[0.16]"
            >
              Cancel plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <p className="text-[11px] text-slate-600">
        Need a higher limit for a client?{" "}
        <Link to="/settings" className="text-brand hover:underline">
          Adjust publishing limits in Settings
        </Link>
        .
      </p>
    </div>
  );
}