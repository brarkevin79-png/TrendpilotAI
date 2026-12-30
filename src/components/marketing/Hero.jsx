import { ArrowRight, Check, Mic, Play, Sparkles, TrendingUp } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import DashboardPreview from "@/components/marketing/DashboardPreview";
import TrendTicker from "@/components/marketing/TrendTicker";

const TRUST = ["No editing skills needed", "Reels & Shorts ready", "Free plan, no card"];

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(1100px 560px at 50% -18%, hsl(25 95% 55% / 0.24), transparent 62%), radial-gradient(700px 420px at 88% 8%, hsl(199 89% 55% / 0.16), transparent 68%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 grid-lines" />
      <div className="pointer-events-none absolute -left-40 top-24 h-80 w-80 animate-drift rounded-full bg-[#3B82F6]/15 blur-[130px]" />
      <div className="pointer-events-none absolute -right-32 top-8 h-96 w-96 animate-drift rounded-full bg-[#F97316]/20 blur-[140px]" />

      <div className="container-x relative pb-12 pt-14 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-medium text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            Live trends · scripts · AI video · auto-publish
            <Sparkles className="h-3.5 w-3.5 text-brand" />
          </span>

          <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.7rem]">
            Turn trending topics into{" "}
            <span className="text-gradient">videos that grow</span> your channel.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-slate-400 sm:text-[16.5px]">
            Pick a niche, press one button and TrendPilot writes the script, builds the visuals, records the
            narration and schedules the post. No editing timeline, no blank page.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="btn-glow h-12 w-full rounded-full bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#C2410C] px-7 text-[15px] font-semibold text-white hover:brightness-110 sm:w-auto"
            >
              <Link to="/register" search={{ returnTo: "/onboarding" }}>
                Start Creating Free
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full rounded-full border-white/15 bg-white/[0.03] px-6 text-[15px] text-white backdrop-blur hover:border-white/25 hover:bg-white/[0.07] sm:w-auto"
            >
              <a href="#how-it-works">
                <Play className="mr-2 h-4 w-4 text-brand" />
                See how it works
              </a>
            </Button>
          </div>

          <ul className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-1.5 text-[11.5px] text-slate-400">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-brand/15">
                  <Check className="h-2.5 w-2.5 text-brand" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto mt-14 max-w-5xl">
          <div className="pointer-events-none absolute inset-x-16 -top-8 h-28 rounded-full bg-[#F97316]/25 blur-[80px]" />

          <div className="pointer-events-none absolute -left-4 top-16 z-20 hidden animate-float-slow rounded-xl border border-white/10 bg-[#0A0F22]/90 px-3 py-2 shadow-2xl backdrop-blur lg:block">
            <p className="flex items-center gap-1 text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
              <TrendingUp className="h-3 w-3 text-brand" /> Trend found
            </p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-white">Opportunity score 92</p>
          </div>

          <div
            className="pointer-events-none absolute -right-3 bottom-20 z-20 hidden animate-float-slow rounded-xl border border-white/10 bg-[#0A0F22]/90 px-3 py-2 shadow-2xl backdrop-blur lg:block"
            style={{ animationDelay: "1.6s" }}
          >
            <p className="flex items-center gap-1 text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
              <Mic className="h-3 w-3 text-brand2" /> Narration
            </p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-white">Ready · 32 seconds</p>
          </div>

          <div className="relative rounded-[1.6rem] bg-gradient-to-b from-white/[0.16] via-white/[0.05] to-transparent p-px shadow-[0_50px_120px_-50px_rgba(124,58,237,0.7)]">
            <div className="overflow-hidden rounded-[calc(1.6rem-1px)] bg-[#060A15]">
              <DashboardPreview />
            </div>
          </div>
        </div>

        <div className="mt-14">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
            Trending in your niche right now
          </p>
          <TrendTicker />
        </div>
      </div>
    </section>
  );
}