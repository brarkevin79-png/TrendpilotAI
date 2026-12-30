import { TrendingUp, Film, CalendarDays, BarChart3, Brain, Target, ShieldCheck, Mic } from "lucide-react";

function MiniBars() {
  const data = [42, 60, 35, 78, 54, 88, 70, 96];
  return (
    <div className="mt-5 flex h-20 items-end gap-1.5">
      {data.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-t-[3px] bg-gradient-to-t from-brand/20 to-brand2/70"
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
}

function MiniScenes() {
  return (
    <div className="mt-5 flex gap-2">
      {["from-[#3B1D7A] to-[#101A3A]", "from-[#0E3B52] to-[#101A3A]", "from-[#4A1D4F] to-[#101A3A]"].map((g, i) => (
        <div key={i} className={`relative aspect-[9/16] flex-1 overflow-hidden rounded-lg bg-gradient-to-br ${g}`}>
          <div className="absolute inset-x-1.5 bottom-1.5 rounded bg-black/40 px-1 py-0.5 text-[8px] text-white/80">
            Scene {i + 1}
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniCalendar() {
  return (
    <div className="mt-5 grid grid-cols-7 gap-1.5">
      {Array.from({ length: 21 }).map((_, i) => {
        const active = [3, 7, 10, 12, 17].includes(i);
        return (
          <div
            key={i}
            className={`h-6 rounded-[5px] border ${active ? "border-brand/40 bg-brand/25" : "border-white/[0.06] bg-white/[0.02]"}`}
          />
        );
      })}
    </div>
  );
}

export default function Features() {
  return (
    <section id="features" className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="pointer-events-none absolute right-0 top-24 h-72 w-72 rounded-full bg-brand/10 blur-[110px]" />
      <div className="container-x relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">The platform</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-[2.5rem]">
              An AI social media manager for every channel you run.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-400">
            Every score is explained, every AI output is editable, and nothing publishes without your approval.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-white">Trend discovery with real sources</h3>
                <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-slate-400">
                  Search interest, momentum, competition and seasonal fit — each topic gets a transparent 0–100
                  opportunity score. Measured data and AI estimates are labelled separately, never blended.
                </p>
              </div>
              <span className="hidden shrink-0 rounded-full border border-white/10 px-3 py-1 text-[11px] text-slate-400 sm:block">
                Updated on demand
              </span>
            </div>
            <MiniBars />
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand2/15 text-brand2">
              <Film className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-semibold text-white">Video studio</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
              Scene-by-scene visuals, AI voiceover, subtitles and brand colours in 9:16, 16:9 or 1:1.
            </p>
            <MiniScenes />
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <CalendarDays className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-semibold text-white">Publishing calendar</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
              Approve, schedule, pause or cancel. Statuses from draft to published, with retry on failures.
            </p>
            <MiniCalendar />
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <BarChart3 className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-semibold text-white">Channel analytics</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
              Instagram and YouTube reported separately, because their metrics mean different things.
            </p>
            <div className="mt-5 space-y-2">
              {[
                { label: "YouTube Shorts", value: "w 68%", cls: "from-red-500/70 to-red-400/20" },
                { label: "Instagram Reels", value: "w 44%", cls: "from-pink-500/70 to-purple-400/20" },
              ].map((r) => (
                <div key={r.label}>
                  <div className="mb-1 flex justify-between text-[10.5px] text-slate-500">
                    <span>{r.label}</span>
                    <span>{r.value.replace("w ", "")}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className={`h-full rounded-full bg-gradient-to-r ${r.cls}`} style={{ width: r.value.replace("w ", "") }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand">
              <Brain className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-semibold text-white">AI Growth Coach</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
              Weekly reports on hooks, lengths and themes that work for your channel, with the next video to make.
            </p>
            <div className="mt-5 rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">This week</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">
                “Your 30–40s explainers retain 2.1× longer than 60s ones. Publish two more this week.”
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-white">Competitor research</h3>
                <p className="text-[12px] text-slate-500">Public data only</p>
              </div>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-400">
              Themes, cadence and content gaps from public channels. Recommendations stay original — never copies.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-white">You stay in control</h3>
                <p className="text-[12px] text-slate-500">Approval-first</p>
              </div>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-400">
              Every video needs your approval before it leaves the queue. Disconnect accounts and delete your data
              anytime.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200">
                <Mic className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-white">Faceless by default</h3>
                <p className="text-[12px] text-slate-500">No camera needed</p>
              </div>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-400">
              Natural AI narration, licensed visuals and captions — built for channels that never show a face.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}