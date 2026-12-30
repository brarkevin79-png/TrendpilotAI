import { BarChart3, CalendarDays, Film, LayoutGrid, Sparkles, TrendingUp, Youtube, Instagram, Mic, Wand2 } from "lucide-react";

const trends = [
  { topic: "AI agents for small business", score: 92, dir: "+38%", momentum: "Rising" },
  { topic: "5-minute productivity systems", score: 84, dir: "+21%", momentum: "Rising" },
  { topic: "Why phone batteries die fast", score: 76, dir: "+9%", momentum: "Steady" },
];

function ScoreRing({ value }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-10 w-10 shrink-0">
      <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke="url(#ring)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
        />
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-white">{value}</span>
    </div>
  );
}

const bars = [38, 52, 44, 66, 58, 74, 88];

export default function DashboardPreview() {
  return (
    <div className="relative rounded-[24px] border border-white/10 bg-[#070C1A]/95 p-1.5 shadow-[0_50px_140px_-50px_rgba(0,0,0,0.95)] sm:p-2">
      <div className="overflow-hidden rounded-[18px] border border-white/[0.06] bg-[#090E1F]">
        {/* top bar */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF5F57]/70" />
            <span className="h-2 w-2 rounded-full bg-[#FEBC2E]/70" />
            <span className="h-2 w-2 rounded-full bg-[#28C840]/70" />
          </div>
          <span className="hidden text-[11px] text-slate-500 sm:block">app.trendpilot.ai / studio</span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">Creator plan</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[52px_1fr] lg:grid-cols-[52px_1fr_260px]">
          {/* rail */}
          <div className="hidden flex-col items-center gap-3 border-r border-white/[0.06] py-4 sm:flex">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#FB923C] to-[#F59E0B]">
              <TrendingUp className="h-4 w-4 text-white" />
            </span>
            {[LayoutGrid, TrendingUp, Wand2, CalendarDays, BarChart3].map((Icon, i) => (
              <span
                key={i}
                className={`grid h-8 w-8 place-items-center rounded-lg ${i === 1 ? "bg-brand/15 text-brand" : "text-slate-500"}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>

          {/* main */}
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Trend radar</p>
                <h3 className="mt-0.5 font-heading text-[15px] font-semibold text-white">Technology · this week</h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                <Sparkles className="h-3 w-3" /> 12 opportunities
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {trends.map((t) => (
                <div
                  key={t.topic}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
                >
                  <ScoreRing value={t.score} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-slate-100">{t.topic}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                      <span className="text-emerald-300">{t.dir}</span> interest · {t.momentum}
                    </p>
                  </div>
                  <span className="hidden rounded-md bg-brand/15 px-2 py-1 text-[10px] font-medium text-brand sm:block">
                    Create
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-400">Opportunity score trend</p>
                <p className="text-[10px] text-slate-500">last 7 days</p>
              </div>
              <div className="mt-2.5 flex h-14 items-end gap-1.5">
                {bars.map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-[3px] bg-gradient-to-t from-brand/25 to-brand2/80"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* right panel */}
          <div className="hidden flex-col gap-3 border-l border-white/[0.06] p-4 lg:flex">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Rendering</p>
                <span className="text-[10px] text-brand">32s · 9:16</span>
              </div>
              <div className="relative mt-2.5 aspect-[9/16] overflow-hidden rounded-lg bg-gradient-to-br from-[#2E1065] via-[#111A3A] to-[#062C3B]">
                <div className="absolute inset-0 grid-lines opacity-60" />
                <div className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/10 backdrop-blur">
                  <Film className="h-4 w-4 text-white" />
                </div>
                <div className="absolute inset-x-2 bottom-2 rounded-md bg-black/45 px-1.5 py-1 text-center text-[9px] leading-tight text-white">
                  “Your phone battery is lying to you.”
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                <Mic className="h-3 w-3 text-brand" /> Voiceover ready
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Scheduled</p>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Instagram className="h-3 w-3 text-pink-400" /> Reel · Today 6:30 PM
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Youtube className="h-3 w-3 text-red-400" /> Short · Tomorrow 9:00 AM
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}