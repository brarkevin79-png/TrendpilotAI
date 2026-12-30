import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Newspaper, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { researchTopic } from "@/lib/research-fns";
import { createProject } from "@/lib/studio-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import StatusPill, { relativeTime } from "@/components/app/StatusPill";
import ResearchForm from "@/components/research/ResearchForm";
import ResearchResult from "@/components/research/ResearchResult";
import { formatDuration } from "@/components/studio/durations";

export const Route = createFileRoute("/_authed/research")({
  component: ResearchPage,
});

function ResearchPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const prefs = workspace?.prefs;
  const [activeId, setActiveId] = useState(null);

  const listQuery = useQuery({
    queryKey: ["research", "list"],
    queryFn: async () => (await base44.entities.TopicResearch.list({ sort: "-created_date", limit: 20 })).items || [],
  });

  const run = useMutation({
    mutationFn: (values) =>
      researchTopic({
        data: {
          ...values,
          tone: prefs?.tone,
          language: prefs?.language,
          niche: prefs?.niche,
          audience: prefs?.audience,
        },
      }),
    onSuccess: ({ research }) => {
      setActiveId(research.id);
      queryClient.invalidateQueries({ queryKey: ["research"] });
      queryClient.invalidateQueries({ queryKey: ["scripts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Research done, script written.");
    },
    onError: (error) => toast.error(error?.message || "Research failed. Please try again."),
  });

  const rows = listQuery.data || [];
  const active = rows.find((row) => row.id === activeId) || (run.data?.research?.id === activeId ? run.data.research : null);

  const scriptQuery = useQuery({
    queryKey: ["research", "script", active?.script_id],
    enabled: Boolean(active?.script_id),
    queryFn: () => base44.entities.VideoScript.get(active.script_id),
  });
  const script =
    scriptQuery.data || (run.data?.script?.id && run.data.script.id === active?.script_id ? run.data.script : null);

  const build = useMutation({
    mutationFn: async (research) => {
      const { project } = await createProject({
        data: {
          scriptId: research.script_id,
          title: research.topic,
          aspect_ratio: "9:16",
          duration: research.duration || 60,
          voice: prefs?.voice || "river",
          style: prefs?.video_style || "Faceless documentary",
          watermark: prefs?.watermark ?? true,
          brand_color: prefs?.brand_color || "#8B5CF6",
          subtitles: true,
        },
      });
      await base44.entities.TopicResearch.update(research.id, { project_id: project.id, status: "In studio" });
      return project;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ["research"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      navigate({ to: "/studio/$projectId", params: { projectId: project.id } });
    },
    onError: (error) => toast.error(error?.message || "Could not create the video project."),
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TopicResearch.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["research", "list"] });
      const previous = queryClient.getQueryData(["research", "list"]);
      queryClient.setQueryData(["research", "list"], (list = []) => list.filter((row) => row.id !== id));
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["research", "list"], context.previous);
      toast.error(error?.message || "Could not delete this research.");
    },
    onSuccess: (_data, id) => {
      if (activeId === id) setActiveId(null);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["research"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Topic research"
        title="Research any topic, get the content ready"
        description="Name a person, an event or a news story. TrendPilot researches it from live sources, keeps only what holds up, and writes the video script from it."
      />

      <ResearchForm
        pending={run.isPending}
        defaultDuration={prefs?.video_length || "60"}
        onSubmit={(values) => run.mutate(values)}
      />

      {run.isError && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">
          {run.error?.message || "Research failed. Please try again."}
        </p>
      )}

      {active && (
        <ResearchResult
          research={active}
          script={script}
          scriptLoading={scriptQuery.isLoading}
          creating={build.isPending && build.variables?.id === active.id}
          onCreate={() => build.mutate(active)}
          onDelete={() => remove.mutate(active.id)}
        />
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-[15px] font-semibold text-white">Recent research</h2>
          <p className="text-[12px] text-slate-500">{rows.length} topics</p>
        </div>

        {listQuery.isLoading && (
          <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading research…
          </div>
        )}

        {!listQuery.isLoading && !rows.length && (
          <EmptyState
            icon={Newspaper}
            title="No topics researched yet"
            description="Start with a life story, a moment in history or a story in the news. You'll get a fact-checked brief, video angles and a finished script."
          />
        )}

        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                row.id === activeId ? "border-brand/40 bg-brand/[0.06]" : "border-white/[0.07] bg-white/[0.02]"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(row.id)}
                className="min-h-11 min-w-0 flex-1 text-left"
              >
                <span className="block truncate text-[13px] font-semibold text-white">{row.topic}</span>
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  <StatusPill value={row.topic_type} />
                  <span className="text-[12px] text-slate-500">
                    {formatDuration(row.duration)} · {relativeTime(row.research_date || row.created_date)}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(row.id)}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                aria-label={`Delete research on ${row.topic}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}