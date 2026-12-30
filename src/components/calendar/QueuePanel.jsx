import { format } from "date-fns";
import { Loader2, Play, RotateCcw, X } from "lucide-react";
import StatusPill, { formatDateTime } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";

export default function QueuePanel({
  queue,
  isLoading,
  selectedDay,
  onClear,
  timezone,
  onSetStatus,
  onPublish,
  publishPending,
}) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-[15px] font-semibold text-white">
          {selectedDay ? format(selectedDay, "EEE, MMM d") : "Publishing queue"}
        </h2>
        {selectedDay && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[12px] text-slate-400 hover:text-white"
          >
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      <div className="mt-3 space-y-2">
        {isLoading && (
          <div className="flex items-center gap-2 py-6 text-[12px] text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading queue…
          </div>
        )}
        {!isLoading && !queue.length && (
          <p className="rounded-xl border border-dashed border-white/[0.1] px-4 py-8 text-center text-[12px] text-slate-500">
            Nothing in this view. Schedule a finished video to see it here.
          </p>
        )}
        {queue.map((job) => (
          <div key={job.id} className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-white">{job.project_title}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {(job.platforms || []).join(" · ")} · {formatDateTime(job.scheduled_at, timezone)}
                </p>
              </div>
              <StatusPill value={job.status} />
            </div>
            {job.error && <p className="mt-1.5 text-[12px] leading-relaxed text-rose-300/80">{job.error}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.status === "Awaiting approval" && (
                <Button
                  size="sm"
                  onClick={() => onSetStatus(job.id, "Scheduled")}
                  className="min-h-11 rounded-md bg-emerald-400/15 px-2 text-[12px] text-emerald-300 hover:bg-emerald-400/25"
                >
                  Approve
                </Button>
              )}
              {job.status === "Scheduled" && (
                <>
                  <Button
                    size="sm"
                    onClick={() => onPublish(job.id)}
                    disabled={publishPending}
                    className="min-h-11 rounded-md bg-brand/20 px-2 text-[12px] text-brand hover:bg-brand/30"
                  >
                    <Play className="mr-1 h-3 w-3" /> Publish now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onSetStatus(job.id, "Paused")}
                    className="min-h-11 rounded-md px-2 text-[12px] text-slate-300 hover:bg-white/[0.06]"
                  >
                    Pause
                  </Button>
                </>
              )}
              {job.status === "Paused" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onSetStatus(job.id, "Scheduled")}
                  className="min-h-11 rounded-md px-2 text-[12px] text-brand hover:bg-brand/10"
                >
                  Resume
                </Button>
              )}
              {job.status === "Failed" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onPublish(job.id)}
                  className="min-h-11 rounded-md px-2 text-[12px] text-amber-300 hover:bg-amber-400/10"
                >
                  <RotateCcw className="mr-1 h-3 w-3" /> Retry
                </Button>
              )}
              {job.status !== "Published" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onSetStatus(job.id, "Cancelled")}
                  className="ml-auto min-h-11 rounded-md px-2 text-[12px] text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}