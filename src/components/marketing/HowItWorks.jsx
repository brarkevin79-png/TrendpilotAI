import { Search, Lightbulb, Film, Send } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Discover",
    text: "TrendPilot researches live sources and scores each topic for momentum, competition and fit with your niche.",
  },
  {
    icon: Lightbulb,
    title: "Create",
    text: "Generate original ideas and scripts built on your audience, tone and best-performing themes.",
  },
  {
    icon: Film,
    title: "Produce",
    text: "Turn a script into a faceless video with AI narration, scene visuals and burned-in subtitles.",
  },
  {
    icon: Send,
    title: "Publish",
    text: "Approve once, then schedule to Instagram Reels and YouTube Shorts from one calendar.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="container-x">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">How it works</p>
          <h2 className="mt-3 text-3xl font-semibold text-white sm:text-[2.5rem]">
            From a trend to a published video, without the busywork.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
            One workflow replaces the research doc, the script file, the editing timeline and the posting reminders.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="group relative rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 transition-colors hover:border-brand/30 hover:bg-white/[0.035]">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand/25 to-brand2/15 text-brand">
                  <s.icon className="h-5 w-5" />
                </span>
                <span className="font-heading text-sm text-slate-600">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-heading text-base font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}