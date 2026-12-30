import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarDays, CalendarPlus, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { attemptPublish, updateJob } from "@/lib/publish-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import StatusPill, { formatDateTime } from "@/components/app/StatusPill";
import DataRow from "@/components/app/DataRow";
import EmptyState from "@/components/app/EmptyState";
import ScheduleDialog from "@/components/studio/ScheduleDialog";
import { formatDuration } from "@/components/studio/durations";
import WeekBoard from "@/components/calendar/WeekBoard";
import MonthGrid from "@/components/calendar/MonthGrid";
import QueuePanel from "@/components/calendar/QueuePanel";
import ProjectPickerDialog from "@/components/calendar/ProjectPickerDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const timezone = workspace?.prefs?.timezone || "UTC";
  const [view, setView] = useState("week");
  const [month, setMonth] = useState(() => new Date());
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedDay, setSelectedDay] = useState(null);
  const [scheduleProject, setScheduleProject] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const jobsQuery = useQuery({
    queryKey: ["jobs"],
    queryFn: async () => (await base44.entities.PublishingJob.list({ sort: "scheduled_at", limit: 100 })).items || [],
  });

  const projectsQuery = useQuery({
    queryKey: ["projects", "ready"],
    queryFn: async () => (await base44.entities.VideoProject.list({ sort: "-created_date", limit: 40 })).items || [],
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const setStatus = useMutation({
    mutationFn: ({ id, status }) => updateJob({ data: { id, status } }),
    onSuccess: invalidate,
  });

  const publish = useMutation({
    mutationFn: (id) => attemptPublish({ data: { id } }),
    onSuccess: invalidate,
  });

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  const jobs = jobsQuery.data || [];
  const dayJobs = selectedDay ? jobs.filter((j) => j.scheduled_at && isSameDay(new Date(j.scheduled_at), selectedDay)) : jobs;
  const queue = dayJobs
    .filter((j) => ["Scheduled", "Awaiting approval", "Processing", "Paused", "Failed"].includes(j.status))
    .sort((a, b) => new Date(a.scheduled_at || 0) - new Date(b.scheduled_at || 0));
  const history = jobs.filter((j) => j.status === "Published" || j.status === "Cancelled").slice(0, 12);
  const readyProjects = (projectsQuery.data || []).filter((p) => ["Storyboard", "Assets ready", "Ready"].includes(p.status));

  const publishError = publish.data && !publish.data.ok ? publish.data.error : null;

  const setJobStatus = (id, status) => setStatus.mutate({ id, status });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Publishing"
        title="Content calendar"
        description="Plan the week, then approve, pause or cancel every post. Nothing is published without your explicit approval."
        actions={
          <>
            <div className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] p-0.5">
              {[
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setView(option.id)}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors max-sm:min-h-11 ${
                    view === option.id ? "bg-brand font-semibold text-[#0B1020]" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <Button
              onClick={() => setPickerOpen(true)}
              className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
            >
              <CalendarPlus className="mr-1.5 h-4 w-4" /> Schedule a video
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-[12px] sm:text-[11px] text-slate-500">
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
          {workspace?.prefs?.auto_publish ? "Auto-publish enabled" : "Approval required"}
        </span>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">{timezone}</span>
      </div>

      {(publishError || publish.isError) && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-[12px] text-rose-200">
          {publishError || publish.error?.message}
        </p>
      )}

      {publish.data?.ok && publish.data?.simulated && (
        <p className="rounded-xl border border-brand/25 bg-brand/[0.07] px-3 py-2.5 text-[12px] text-brand">
          {publish.data.message}
        </p>
      )}

      {view === "week" ? (
        <div className="space-y-4">
          <WeekBoard
            weekStart={weekStart}
            jobs={jobs}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onShift={(n) => setWeekStart((w) => addWeeks(w, n))}
            onToday={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}
            timezone={timezone}
          />
          <QueuePanel
            queue={queue}
            isLoading={jobsQuery.isLoading}
            selectedDay={selectedDay}
            onClear={() => setSelectedDay(null)}
            timezone={timezone}
            onSetStatus={setJobStatus}
            onPublish={(id) => publish.mutate(id)}
            publishPending={publish.isPending}
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <MonthGrid
            month={month}
            days={monthDays}
            jobs={jobs}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onPrev={() => setMonth((m) => subMonths(m, 1))}
            onNext={() => setMonth((m) => addMonths(m, 1))}
          />
          <QueuePanel
            queue={queue}
            isLoading={jobsQuery.isLoading}
            selectedDay={selectedDay}
            onClear={() => setSelectedDay(null)}
            timezone={timezone}
            onSetStatus={setJobStatus}
            onPublish={(id) => publish.mutate(id)}
            publishPending={publish.isPending}
          />
        </div>
      )}

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-[15px] font-semibold text-white">Ready to publish</h2>
            <p className="text-[11.5px] text-slate-500">Videos with a storyboard can be added to the queue.</p>
          </div>
          <Link to="/studio" className="text-[11.5px] font-medium text-brand hover:underline">
            Open studio
          </Link>
        </div>

        {!readyProjects.length ? (
          <div className="mt-3">
            <EmptyState
              icon={CalendarDays}
              title="No videos are ready yet"
              description="Finish a video in the studio — plan the scenes and generate narration — then schedule it here."
              action={
                <Button asChild size="sm" className="rounded-lg bg-brand text-[#0B1020] hover:bg-brand/90">
                  <Link to="/studio">Go to studio</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {readyProjects.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-white">{p.title}</p>
                  <p className="text-[12px] sm:text-[10.5px] text-slate-500">
                    {p.status} · {formatDuration(p.duration)}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setScheduleProject(p)}
                  className="h-7 rounded-md bg-white/[0.06] px-2 text-[12px] sm:text-[10.5px] text-white hover:bg-white/[0.12] max-sm:min-h-11"
                >
                  <Plus className="mr-1 h-3 w-3" /> Schedule
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <h2 className="font-heading text-[15px] font-semibold text-white">Publishing history</h2>
          <div className="mt-3 space-y-2 sm:hidden">
            {history.map((j) => (
              <div key={j.id} className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
                <p className="truncate text-[13px] font-medium text-white">{j.project_title}</p>
                <div className="mt-1.5 space-y-1">
                  <DataRow label="Platforms">{(j.platforms || []).join(", ") || "—"}</DataRow>
                  <DataRow label="Scheduled">{formatDateTime(j.scheduled_at, timezone)}</DataRow>
                  <DataRow label="Status">
                    <StatusPill value={j.status} />
                  </DataRow>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-[11.5px]">
              <thead className="text-[10px] uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="pb-2 pr-3 font-medium">Video</th>
                  <th className="pb-2 pr-3 font-medium">Platforms</th>
                  <th className="pb-2 pr-3 font-medium">Scheduled</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {history.map((j) => (
                  <tr key={j.id}>
                    <td className="py-2 pr-3 text-slate-300">{j.project_title}</td>
                    <td className="py-2 pr-3 text-slate-500">{(j.platforms || []).join(", ")}</td>
                    <td className="py-2 pr-3 text-slate-500">{formatDateTime(j.scheduled_at, timezone)}</td>
                    <td className="py-2">
                      <StatusPill value={j.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ProjectPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        projects={readyProjects}
        onPick={(project) => {
          setPickerOpen(false);
          setScheduleProject(project);
        }}
      />

      <ScheduleDialog project={scheduleProject} open={!!scheduleProject} onOpenChange={(v) => !v && setScheduleProject(null)} />
    </div>
  );
}