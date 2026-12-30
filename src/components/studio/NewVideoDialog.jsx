import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wand2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { generateScript } from "@/lib/ai-fns";
import { createProject } from "@/lib/studio-fns";
import { workspaceQuery } from "@/lib/workspace";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DURATION_OPTIONS, formatDuration, isLongForm } from "@/components/studio/durations";

export default function NewVideoDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const prefs = workspace?.prefs;

  const [mode, setMode] = useState("topic");
  const [topic, setTopic] = useState("");
  const [scriptId, setScriptId] = useState("");
  const [duration, setDuration] = useState("30");
  const [aspect, setAspect] = useState("9:16");
  const [voice, setVoice] = useState("river");

  const scriptsQuery = useQuery({
    queryKey: ["scripts", "picker"],
    queryFn: async () => (await base44.entities.VideoScript.list({ sort: "-created_date", limit: 20 })).items || [],
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setDuration(prefs?.video_length || "30");
      setVoice(prefs?.voice || "river");
      setTopic("");
      setScriptId("");
      setMode("topic");
    }
  }, [open, prefs?.video_length, prefs?.voice]);

  const create = useMutation({
    mutationFn: async () => {
      if (mode === "script" && scriptId) {
        const script = await base44.entities.VideoScript.get(scriptId);
        const { project } = await createProject({
          data: {
            scriptId: script.id,
            title: script.title,
            aspect_ratio: aspect,
            duration: Number(duration),
            voice,
            style: prefs?.video_style || "Faceless documentary",
            watermark: prefs?.watermark ?? true,
            brand_color: prefs?.brand_color || "#8B5CF6",
            subtitles: true,
          },
        });
        return project;
      }

      const { script } = await generateScript({
        data: {
          topic: topic.trim(),
          duration: Number(duration),
          tone: prefs?.tone || "Educational",
          niche: prefs?.niche,
          audience: prefs?.audience,
          language: prefs?.language,
        },
      });
      const { project } = await createProject({
        data: {
          scriptId: script.id,
          title: script.title || topic.trim(),
          aspect_ratio: aspect,
          duration: Number(duration),
          voice,
          style: prefs?.video_style || "Faceless documentary",
          watermark: prefs?.watermark ?? true,
          brand_color: prefs?.brand_color || "#8B5CF6",
          subtitles: true,
        },
      });
      return project;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["scripts"] });
      onOpenChange(false);
      navigate({ to: "/studio/$projectId", params: { projectId: project.id } });
    },
  });

  const disabled = create.isPending || (mode === "topic" ? topic.trim().length < 3 : !scriptId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">New video</DialogTitle>
          <DialogDescription className="text-slate-400">
            Start from a topic and let TrendPilot write the script, or reuse a script you already have.
          </DialogDescription>
        </DialogHeader>

        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {[
            { id: "topic", label: "From a topic" },
            { id: "script", label: "From my scripts" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                mode === m.id ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {mode === "topic" ? (
            <div>
              <Label className="text-[12px] text-slate-300">Video topic</Label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Why your phone battery dies so fast"
                className="mt-1.5 border-white/10 bg-[#070B18] text-white placeholder:text-slate-600"
              />
            </div>
          ) : (
            <div>
              <Label className="text-[12px] text-slate-300">Saved script</Label>
              <Select value={scriptId} onValueChange={setScriptId}>
                <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                  <SelectValue placeholder={scriptsQuery.isLoading ? "Loading scripts…" : "Choose a script"} />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                  {(scriptsQuery.data || []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.title} · {formatDuration(s.duration)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!scriptsQuery.isLoading && !scriptsQuery.data?.length && (
                <p className="mt-1.5 text-[11px] text-slate-500">No scripts yet. Generate one from a topic instead.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[12px] text-slate-300">Length</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                  {DURATION_OPTIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px] text-slate-300">Format</Label>
              <Select value={aspect} onValueChange={setAspect}>
                <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                  <SelectItem value="9:16">9:16 vertical</SelectItem>
                  <SelectItem value="16:9">16:9 landscape</SelectItem>
                  <SelectItem value="1:1">1:1 square</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLongForm(duration) && (
            <p className="rounded-lg border border-brand/20 bg-brand/[0.07] px-3 py-2 text-[11px] leading-relaxed text-brand">
              Long-form: TrendPilot writes a sectioned script, builds a fuller storyboard and voices the narration in
              parts. 16:9 landscape suits YouTube best.
            </p>
          )}

          <div>
            <Label className="text-[12px] text-slate-300">AI voice</Label>
            <Select value={voice} onValueChange={setVoice}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {[
                  { id: "river", label: "River — calm, neutral" },
                  { id: "honey", label: "Honey — warm, soft" },
                  { id: "sunny", label: "Sunny — bright, upbeat" },
                  { id: "storm", label: "Storm — formal, authoritative" },
                  { id: "spark", label: "Spark — energetic, quick" },
                ].map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {create.isError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
              {create.error?.message || "Could not create this video."}
            </p>
          )}
        </div>

        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-300 hover:bg-white/[0.06]">
            Cancel
          </Button>
          <Button
            disabled={disabled}
            onClick={() => create.mutate()}
            className="bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {create.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Wand2 className="mr-1.5 h-4 w-4" />}
            {create.isPending ? "Writing script…" : "Create video"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}