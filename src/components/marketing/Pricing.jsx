import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

export default function Pricing() {
  const [cycle, setCycle] = useState("monthly");

  return (
    <section id="pricing" className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Pricing</p>
          <h2 className="mt-3 text-3xl font-semibold text-white sm:text-[2.5rem]">
            Start free. Upgrade when your channel does.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
            Every plan includes the full workflow. Higher tiers add volume, channels and deeper research.
          </p>

          <div className="mt-7 inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] p-1">
            {[
              { id: "monthly", label: "Monthly" },
              { id: "annual", label: "Annual · 2 months free" },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCycle(c.id)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  cycle === c.id ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => {
            const amount = cycle === "annual" ? plan.annual : plan.monthly;
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-6 ${
                  plan.highlight
                    ? "border-brand/40 bg-gradient-to-b from-brand/[0.13] to-white/[0.02] shadow-[0_30px_80px_-40px_rgba(139,92,246,0.6)]"
                    : "border-white/[0.07] bg-white/[0.02]"
                }`}
              >
                {plan.highlight && (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F59E0B] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                    <Sparkles className="h-3 w-3" /> Most popular
                  </span>
                )}
                <h3 className="font-heading text-lg font-semibold text-white">{plan.name}</h3>
                <p className="mt-0.5 text-[12.5px] text-slate-400">{plan.tagline}</p>
                <div className="mt-5 flex items-end gap-1">
                  <span className="font-heading text-3xl font-semibold text-white">
                    {plan.monthly === 0 ? "CA$0" : `CA$${amount}`}
                  </span>
                  <span className="pb-1 text-[12px] text-slate-500">
                    {plan.monthly === 0 ? "forever" : cycle === "annual" ? "/ year" : "/ month"}
                  </span>
                </div>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-300">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className={`mt-6 w-full rounded-xl font-semibold ${
                    plan.highlight
                      ? "btn-glow bg-gradient-to-r from-[#EA580C] to-[#C2410C] hover:brightness-110"
                      : "bg-white/[0.06] text-white hover:bg-white/[0.12]"
                  }`}
                >
                  <Link to="/register" search={{ plan: plan.id, returnTo: "/onboarding" }}>
                    {plan.monthly === 0 ? "Start free" : `Choose ${plan.name}`}
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-[11.5px] text-slate-500">
          Prices in Canadian dollars, excluding tax. Plans and usage limits are configurable in the admin area.
        </p>
      </div>
    </section>
  );
}