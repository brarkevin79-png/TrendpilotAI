import { format, isSameDay, isSameMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { STATUS_DOT } from "@/components/calendar/status";
import { cn } from "@/lib/utils";

export default function MonthGrid({ month, days, jobs, selectedDay, onSelectDay, onPrev, onNext }) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-[15px] font-semibold text-white">{format(month, "MMMM yyyy")}</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/[0.06] hover:text-white"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/[0.06] hover:text-white"
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11.5px] uppercase tracking-wide text-slate-600">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const dayList = jobs.filter((j) => j.scheduled_at && isSameDay(new Date(j.scheduled_at), day));
          const active = selectedDay && isSameDay(day, selectedDay);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelectDay(active ? null : day)}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-lg border text-[12px] transition-colors",
                active
                  ? "border-brand/50 bg-brand/20 text-white"
                  : isSameMonth(day, month)
                    ? "border-white/[0.06] text-slate-300 hover:border-white/20"
                    : "border-transparent text-slate-700",
              )}
            >
              <span>{format(day, "d")}</span>
              <span className="mt-1 flex gap-0.5">
                {dayList.slice(0, 3).map((j) => (
                  <span key={j.id} className={cn("h-1 w-1 rounded-full", STATUS_DOT[j.status] || "bg-slate-600")} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-3 border-t border-white/[0.06] pt-3 text-[11.5px] text-slate-500">
        {["Scheduled", "Awaiting approval", "Published", "Failed"].map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[s])} /> {s}
          </span>
        ))}
      </div>
    </section>
  );
}