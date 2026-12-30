import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clapperboard, FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { deleteProject } from "@/lib/studio-fns";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import StatusPill, { relativeTime } from "@/components/app/StatusPill";
import NewVideoDialog from "@/components/studio/NewVideoDialog";
import { formatDuration } from "@/components/studio/durations";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/studio/")({
  component: StudioPage,
});

function StudioPage() {
  const queryClient = useQueryClient();
  const [newOpen, setNewOpen] = useState(false);

  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await base44.entities.VideoProject.list({ sort: "-created_date", limit: 40 })).items || [],
  });

  const scriptsQuery = useQuery({
    queryKey: ["scripts"],
    queryFn: async () => (await base44.entities.VideoScript.list({ sort: "-created_date", limit: 30 })).items || [],
  });

  const remove = useMutation({
    mutationFn: (id) => deleteProject({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["scripts"] });
    },
  });

  const removeScript = useMutation({
    mutationFn: (id) => base44.entities.VideoScript.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["scripts"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Video studio"
        title="Your faceless video workspace"
        description="Write or import a script, plan scenes, generate narration and visuals, then approve it for publishing."
        actions={
          <Button onClick={() => setNewOpen(true)} className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold">
            <Plus className="mr-1.5 h-4 w-4" /> New video
          </Button>
        }
      />

      {projectsQuery.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading projects…
        </div>
      )}

      {!projectsQuery.isLoading && !projectsQuery.data?.length && (
        <EmptyState
          icon={Clapperboard}
          title="No videos yet"
          description="Create your first video from a topic — TrendPilot writes the script, plans the scenes and narrates it for you."
          action={
            <Button onClick={() => setNewOpen(true)} className="rounded-lg bg-brand text-white hover:bg-brand/90">
              Create my first video
            </Button>
          }
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(projectsQuery.data || []).map((p) => (
          <div key={p.id} className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <Link to="/studio/$projectId" params={{ projectId: p.id }} className="group">
              <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#241354] to-[#0A1830]">
                <Clapperboard className="h-7 w-7 text-white/30 transition-transform group-hover:scale-110" />
              </div>
              <h3 className="mt-3 line-clamp-2 text-[13px] font-semibold leading-snug text-white">{p.title}</h3>
            </Link>
            <div className="mt-2 flex items-center gap-1.5">
              <StatusPill value={p.status} />
              <span className="text-[12px] sm:text-[10.5px] text-slate-500">
                {p.aspect_ratio} · {formatDuration(p.duration)}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
              <span className="text-[12px] sm:text-[10.5px] text-slate-600">{relativeTime(p.updated_date || p.created_date)}</span>
              <div className="flex items-center gap-1">
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="h-7 rounded-md px-2 text-[12px] sm:text-[11px] text-brand hover:bg-brand/10 max-sm:min-h-11">
                  <Link to="/studio/$projectId" params={{ projectId: p.id }}>
                    Open
                  </Link>
                </Button>
                <button
                  type="button"
                  onClick={() => remove.mutate(p.id)}
                  className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-600 hover:bg-rose-500/10 hover:text-rose-300 max-sm:min-h-11 max-sm:min-w-11"
                  aria-label="Delete project"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-brand" />
          <h2 className="font-heading text-[15px] font-semibold text-white">Script library</h2>
        </div>
        <div className="mt-3 divide-y divide-white/[0.05]">
          {(scriptsQuery.data || []).map((s) => (
            <div key={s.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-white">{s.title}</p>
                <p className="text-[12px] sm:text-[10.5px] text-slate-500">
                  {formatDuration(s.duration)} · {s.word_count || 0} words · {s.tone || "—"} · {relativeTime(s.created_date)}
                </p>
              </div>
              <StatusPill value={s.status} />
              <button
                type="button"
                onClick={() => removeScript.mutate(s.id)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-rose-500/10 hover:text-rose-300"
                aria-label="Delete script"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!scriptsQuery.isLoading && !scriptsQuery.data?.length && (
            <p className="py-6 text-center text-[12px] text-slate-500">
              Scripts appear here once you create a video from a topic or idea.
            </p>
          )}
        </div>
      </section>

      <NewVideoDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}