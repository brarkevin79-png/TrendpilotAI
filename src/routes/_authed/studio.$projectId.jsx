import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Clapperboard, Layers, Loader2, Mic } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { planScenes, generateNarration, generateCaption } from "@/lib/ai-fns";
import { updateProject, updateScript } from "@/lib/studio-fns";
import PageHeader from "@/components/app/PageHeader";
import StatusPill from "@/components/app/StatusPill";
import ProjectPanel from "@/components/studio/ProjectPanel";
import VideoPreview from "@/components/studio/VideoPreview";
import SceneBoard from "@/components/studio/SceneBoard";
import ExportPanel from "@/components/studio/ExportPanel";
import ScheduleDialog from "@/components/studio/ScheduleDialog";
import { formatDuration } from "@/components/studio/durations";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/studio/$projectId")({
  component: StudioWorkspace,
});

const PROGRESS = { Draft: 10, Storyboard: 35, "Assets ready": 70, Ready: 100, Failed: 0 };

function StudioWorkspace() {
  const { projectId } = Route.useParams();
  const queryClient = useQueryClient();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [autoFill, setAutoFill] = useState(0);

  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => base44.entities.VideoProject.get(projectId),
  });
  const project = projectQuery.data;

  const scenesQuery = useQuery({
    queryKey: ["scenes", projectId],
    queryFn: async () =>
      (await base44.entities.VideoScene.filter({ project_id: projectId }, { sort: "order", limit: 60 })).items || [],
  });

  const scriptQuery = useQuery({
    queryKey: ["script", project?.script_id],
    queryFn: () => base44.entities.VideoScript.get(project.script_id),
    enabled: !!project?.script_id,
  });
  const script = scriptQuery.data;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    queryClient.invalidateQueries({ queryKey: ["scenes", projectId] });
    queryClient.invalidateQueries({ queryKey: ["script", project?.script_id] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const scenes = useMutation({
    mutationFn: () => planScenes({ data: { projectId } }),
    onSuccess: () => {
      invalidateAll();
      // a new storyboard fills its topic-matched visuals straight away
      setAutoFill((n) => n + 1);
    },
  });

  const narration = useMutation({
    mutationFn: () => generateNarration({ data: { projectId } }),
    onSuccess: invalidateAll,
  });

  const caption = useMutation({
    mutationFn: () => generateCaption({ data: { projectId } }),
    onSuccess: invalidateAll,
  });

  const patchProject = useMutation({
    mutationFn: (patch) => updateProject({ data: { id: projectId, ...patch } }),
    onSuccess: invalidateAll,
  });

  const patchScript = useMutation({
    mutationFn: (patch) => updateScript({ data: { id: project.script_id, ...patch } }),
    onSuccess: invalidateAll,
  });

  if (projectQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-10 text-[12.5px] text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading project…
      </div>
    );
  }

  if (projectQuery.isError || !project) {
    return (
      <div className="rounded-2xl border border-white/[0.08] p-8 text-center">
        <p className="text-[13px] text-slate-300">This project could not be found, or you don't have access to it.</p>
        <Button asChild size="sm" className="mt-4 rounded-lg bg-white/[0.06] text-white hover:bg-white/[0.12]">
          <Link to="/studio">Back to studio</Link>
        </Button>
      </div>
    );
  }

  const progress = PROGRESS[project.status] ?? 10;
  const errorMessage = scenes.error?.message || narration.error?.message || caption.error?.message;

  return (
    <div className="space-y-5">
      <Link to="/studio" className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-500 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <PageHeader
        eyebrow="Video workspace"
        title={project.title}
        description={`${project.aspect_ratio} · ${formatDuration(project.duration)} · ${project.style || "Faceless documentary"}${project.narration_url ? " · narration ready" : " · no narration yet"}`}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={scenes.isPending || !project.script_id}
              onClick={() => scenes.mutate()}
              className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07]"
            >
              {scenes.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Layers className="mr-1.5 h-4 w-4 text-brand" />}
              {scenes.isPending ? "Planning…" : "Plan scenes"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={narration.isPending || !project.script_id}
              onClick={() => narration.mutate()}
              className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07]"
            >
              {narration.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Mic className="mr-1.5 h-4 w-4 text-brand" />}
              {narration.isPending ? "Recording…" : project.narration_url ? "Regenerate narration" : "Generate narration"}
            </Button>
            <Button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
            >
              <CalendarClock className="mr-1.5 h-4 w-4" /> Schedule
            </Button>
          </>
        }
      />

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusPill value={project.status} />
            <span className="text-[11px] text-slate-500">
              {scenesQuery.data?.length || 0} scenes · {(scenesQuery.data || []).filter((s) => s.image_url || s.clip_url).length} with
              visuals
            </span>
          </div>
          <span className="text-[11px] text-slate-500">{progress}% ready</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand2 transition-all" style={{ width: `${progress}%` }} />
        </div>
        {project.error && (
          <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
            {project.error}
          </p>
        )}
        {errorMessage && (
          <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <ProjectPanel
          project={project}
          script={script}
          savingScript={patchScript.isPending}
          generatingCaption={caption.isPending}
          onSaveScript={(patch) => patchScript.mutate(patch)}
          onUpdateProject={(patch) => patchProject.mutate(patch)}
          onGenerateCaption={() => caption.mutate()}
        />
        <div className="lg:sticky lg:top-6 lg:self-start">
          <VideoPreview project={project} scenes={scenesQuery.data || []} />
          {!project.narration_url && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.07] p-3">
              <Clapperboard className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p className="text-[11px] leading-relaxed text-amber-100/80">
                Generate the narration to hear your preview with audio. Storyboard visuals follow the script's subject,
                era and people, and fill in automatically; regenerate any scene below.
              </p>
            </div>
          )}
        </div>
      </div>

      <SceneBoard projectId={projectId} scenes={scenesQuery.data || []} autoFill={autoFill} />

      <ExportPanel project={project} scenes={scenesQuery.data || []} />

      <ScheduleDialog project={project} open={scheduleOpen} onOpenChange={setScheduleOpen} />
    </div>
  );
}