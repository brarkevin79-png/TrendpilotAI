import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lightbulb, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { generateIdeas, generateScript } from "@/lib/ai-fns";
import { createProject } from "@/lib/studio-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import IdeaCard from "@/components/ideas/IdeaCard";
import IdeaEditDialog from "@/components/ideas/IdeaEditDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/ideas")({
  validateSearch: (search) => ({ trend: typeof search.trend === "string" ? search.trend : undefined }),
  component: IdeasPage,
});

function IdeasPage() {
  const { trend } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const prefs = workspace?.prefs;

  const [niche, setNiche] = useState("");
  const [count, setCount] = useState("10");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (prefs?.niche && prefs.niche !== "General") setNiche((v) => v || prefs.niche);
  }, [prefs?.niche]);

  const ideasQuery = useQuery({
    queryKey: ["ideas"],
    queryFn: async () => (await base44.entities.ContentIdea.list({ sort: "-created_date", limit: 60 })).items || [],
  });

  const generate = useMutation({
    mutationFn: () =>
      generateIdeas({
        data: {
          niche: niche.trim(),
          audience: prefs?.audience,
          tone: prefs?.tone,
          count: Number(count),
          trends: trend ? [trend] : undefined,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ideas"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });

  const createVideo = useMutation({
    mutationFn: async (idea) => {
      const parsed = parseInt(String(idea.suggested_length || "").replace(/\D/g, ""), 10);
      const duration = Math.min(60, Math.max(15, parsed || Number(prefs?.video_length) || 30));
      const { script } = await generateScript({
        data: {
          ideaId: idea.id,
          topic: idea.title,
          hook: idea.hook,
          duration,
          tone: prefs?.tone || "Educational",
          niche: idea.niche || prefs?.niche,
          audience: idea.audience || prefs?.audience,
          language: prefs?.language,
        },
      });
      const { project } = await createProject({
        data: {
          scriptId: script.id,
          ideaId: idea.id,
          title: idea.title,
          aspect_ratio: "9:16",
          duration,
          voice: prefs?.voice || "river",
          style: prefs?.video_style || "Faceless documentary",
          watermark: prefs?.watermark ?? true,
          brand_color: prefs?.brand_color || "#8B5CF6",
          subtitles: true,
        },
      });
      return project;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ["ideas"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      navigate({ to: "/studio/$projectId", params: { projectId: project.id } });
    },
  });

  const saveIdea = useMutation({
    mutationFn: ({ id, ...patch }) => base44.entities.ContentIdea.update(id, patch),
    onMutate: async ({ id, ...patch }) => {
      await queryClient.cancelQueries({ queryKey: ["ideas"] });
      const previous = queryClient.getQueryData(["ideas"]);
      queryClient.setQueryData(["ideas"], (rows = []) =>
        rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["ideas"], context.previous);
      toast.error(error?.message || "Could not save this idea.");
    },
    onSuccess: () => setEditing(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ideas"] }),
  });

  const removeIdea = useMutation({
    mutationFn: (id) => base44.entities.ContentIdea.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["ideas"] });
      const previous = queryClient.getQueryData(["ideas"]);
      queryClient.setQueryData(["ideas"], (rows = []) => rows.filter((row) => row.id !== id));
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["ideas"], context.previous);
      toast.error(error?.message || "Could not delete this idea.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ideas"] }),
  });

  const ideas = (ideasQuery.data || []).filter((i) => {
    if (filter === "saved") return i.status === "Saved" || i.status === "Used";
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Idea generator"
        title="Original ideas for your channel"
        description="Ideas are built from your niche, audience, tone and the trends you researched. Nothing is copied from another creator."
        actions={
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-slate-400">
            {workspace?.usage?.idea || 0} / {workspace?.plan?.limits?.ideas ?? "∞"} ideas this month
          </span>
        }
      />

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_150px_auto] sm:items-end">
          <div>
            <Label className="text-[12px] text-slate-300">Niche</Label>
            <Input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Personal finance"
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
            />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">How many</Label>
            <Select value={count} onValueChange={setCount}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {["10", "15", "20"].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c} ideas
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            disabled={generate.isPending || niche.trim().length < 2}
            onClick={() => generate.mutate()}
            className="btn-glow h-10 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {generate.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
            {generate.isPending ? "Generating…" : "Generate ideas"}
          </Button>
        </div>

        {trend && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[11px] text-brand">
            <Sparkles className="h-3 w-3" /> Grounded in: {trend}
          </p>
        )}

        {generate.isError && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
            {generate.error?.message || "Idea generation failed. Please try again."}
          </p>
        )}
        {createVideo.isError && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
            {createVideo.error?.message || "Could not start the video. Please try again."}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {[
            { id: "all", label: "All ideas" },
            { id: "saved", label: "Saved & used" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                filter === f.id ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">{ideas.length} ideas</p>
      </div>

      {ideasQuery.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading ideas…
        </div>
      )}

      {!ideasQuery.isLoading && !ideas.length && (
        <EmptyState
          icon={Lightbulb}
          title="Your idea library is empty"
          description="Generate your first batch. Every idea includes a hook, concept, audience, format and the reason it should perform."
        />
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            creating={createVideo.isPending && createVideo.variables?.id === idea.id}
            onCreateVideo={(i) => createVideo.mutate(i)}
            onEdit={setEditing}
            onDelete={(id) => removeIdea.mutate(id)}
            onSave={(i) => saveIdea.mutate({ id: i.id, status: "Saved" })}
          />
        ))}
      </div>

      <IdeaEditDialog
        idea={editing}
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        saving={saveIdea.isPending}
        onSave={(payload) => saveIdea.mutate(payload)}
      />
    </div>
  );
}