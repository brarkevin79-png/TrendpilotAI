import { Quote } from "lucide-react";

const testimonials = [
  {
    quote:
      "I used to spend my Sunday planning five Reels. Now I review the trend radar for ten minutes and the week is scheduled.",
    name: "Sample creator profile",
    role: "Faceless history channel · illustrative placeholder",
    initials: "SC",
  },
  {
    quote:
      "The growth report finally told me something useful: my 30-second explainers hold attention far better than my minute-long ones.",
    name: "Sample agency profile",
    role: "Social media agency · illustrative placeholder",
    initials: "SA",
  },
  {
    quote:
      "Having captions, narration and the calendar in one place is the part that actually saves me money each month.",
    name: "Sample small business",
    role: "Local fitness studio · illustrative placeholder",
    initials: "SB",
  },
];

export default function Testimonials() {
  return (
    <section className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Testimonials</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold text-white sm:text-[2.4rem]">
              Built for people who publish every week.
            </h2>
          </div>
          <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-[11px] font-medium text-amber-200">
            Sample placeholders — not real customer quotes
          </span>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.name} className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
              <Quote className="h-5 w-5 text-brand/70" />
              <blockquote className="mt-4 flex-1 text-[13.5px] leading-relaxed text-slate-300">“{t.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-white/[0.06] pt-4">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand/40 to-brand2/30 text-[11px] font-semibold text-white">
                  {t.initials}
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-white">{t.name}</p>
                  <p className="text-[11px] text-slate-500">{t.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}