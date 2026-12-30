import { addDays, format, isSameDay, isToday } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { STATUS_DOT } from "@/components/calendar/status";
import { cn } from "@/lib/utils";

export default function WeekBoard({ weekStart, jobs, selectedDay, onSelectDay, onShift, onToday, timezone }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const range = `${format(weekStart, "MMM d")} – ${format(addDays(weekStart, 6), "MMM d")}`;

  const timeOf = (iso) =>
    iso
      ? new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone })
      : "No time";

  const planned = jobs.filter((j) => j.scheduled_at && days.some((d) => isSameDay(new Date(j.scheduled_at), d)));

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[15px] font-semibold text-white">This week</h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {range} · {planned.length} planned · times in {timezone}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShift(-1)}
            aria-label="Previous week"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="min-h-11 rounded-lg border border-white/10 px-3 text-[12px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => onShift(1)}
            aria-label="Next week"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-7">
        {days.map((day) => {
          const dayJobs = jobs
            .filter((j) => j.scheduled_at && isSameDay(new Date(j.scheduled_at), day))
            .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
          const active = selectedDay && isSameDay(day, selectedDay);
          const today = isToday(day);

          return (
            <div
              key={day.toISOString()}
              className={cn(
                "rounded-xl border p-2 transition-colors",
                active ? "border-brand/50 bg-brand/[0.08]" : "border-white/[0.06] bg-white/[0.015]",
              )}
            >
              <button type="button" onClick={() => onSelectDay(active ? null : day)} className="w-full text-left">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {format(day, "EEE")}
                </p>
                <p className={cn("mt-0.5 text-[13px] font-semibold", today ? "text-brand" : "text-white")}>
                  {format(day, "d MMM")}
                  {today && <span className="ml-1 text-[11.5px] font-medium uppercase text-brand/80">Today</span>}
                </p>
              </button>

              <div className="mt-2 space-y-1.5">
                {!dayJobs.length && <p className="text-[12px] text-slate-600">Nothing planned</p>}
                {dayJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-lg border border-white/[0.07] bg-[#0A0F22]/70 p-1.5"
                    title={job.project_title}
                  >
                    <div className="flex items-center gap-1">
                      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[job.status] || "bg-slate-600")} />
                      <span className="truncate text-[11.5px] font-medium text-slate-300">{timeOf(job.scheduled_at)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-white">{job.project_title}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-slate-500">{(job.platforms || []).join(" · ")}</p>
                  </div>
                ))}
              </div>
            </div>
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