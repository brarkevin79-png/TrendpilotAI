import { useEffect, useState } from "react";
import { Check, Loader2, Save, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DURATION_OPTIONS } from "@/components/studio/durations";

const VOICES = [
  { id: "river", label: "River — calm, neutral" },
  { id: "honey", label: "Honey — warm, soft" },
  { id: "sunny", label: "Sunny — bright, upbeat" },
  { id: "storm", label: "Storm — formal, authoritative" },
  { id: "spark", label: "Spark — energetic, quick" },
];

const STYLES = ["Faceless documentary", "Kinetic typography", "Stock footage montage", "AI visuals", "Screen recording"];
const MUSIC = ["None", "Ambient (licensed)", "Uplifting (licensed)", "Cinematic (licensed)", "Lo-fi (licensed)"];

export default function ProjectPanel({ project, script, onSaveScript, onUpdateProject, onGenerateCaption, savingScript, generatingCaption }) {
  const [draft, setDraft] = useState({ hook: "", body: "", conclusion: "", cta: "", title: "" });
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (script) {
      setDraft({
        hook: script.hook || "",
        body: script.body || "",
        conclusion: script.conclusion || "",
        cta: script.cta || "",
        title: script.title || "",
      });
    }
  }, [script?.id, script?.updated_date]);

  useEffect(() => {
    setCaption(project?.caption || "");
  }, [project?.id, project?.updated_date]);

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const words = [draft.hook, draft.body, draft.conclusion, draft.cta].join(" ").split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-[15px] font-semibold text-white">Script</h2>
            <p className="text-[12px] text-slate-500">
              {words} words · about {Math.round((words / 2.6) || 0)}s of narration
            </p>
          </div>
          {script?.status === "Approved" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[12px] text-emerald-300">
              <Check className="h-3 w-3" /> Approved
            </span>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!script}
              onClick={() => onSaveScript({ status: "Approved" })}
              className="min-h-11 rounded-md px-2 text-[12px] text-slate-300 hover:bg-white/[0.06]"
            >
              Approve
            </Button>
          )}
        </div>

        {!script ? (
          <p className="mt-3 rounded-xl border border-dashed border-white/[0.12] px-4 py-6 text-center text-[12px] text-slate-500">
            This project has no script. Create a new video from a topic to generate one.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {[
              { key: "title", label: "Title", rows: 0 },
              { key: "hook", label: "Hook", rows: 2 },
              { key: "body", label: "Main content", rows: 7 },
              { key: "conclusion", label: "Conclusion", rows: 2 },
              { key: "cta", label: "Call to action", rows: 2 },
            ].map((f) =>
              f.rows === 0 ? (
                <div key={f.key}>
                  <Label className="text-[12px] text-slate-400">{f.label}</Label>
                  <Input
                    value={draft[f.key]}
                    onChange={(e) => set(f.key, e.target.value)}
                    className="mt-1 border-white/10 bg-[#070B18] text-white"
                  />
                </div>
              ) : (
                <div key={f.key}>
                  <Label className="text-[12px] text-slate-400">{f.label}</Label>
                  <Textarea
                    rows={f.rows}
                    value={draft[f.key]}
                    onChange={(e) => set(f.key, e.target.value)}
                    className="mt-1 border-white/10 bg-[#070B18] text-[12.5px] leading-relaxed text-white"
                  />
                </div>
              ),
            )}

            {script.source_notes && (
              <p className="selectable-text rounded-lg border border-amber-400/20 bg-amber-400/[0.07] px-3 py-2 text-[12px] leading-relaxed text-amber-100/80">
                Verify before publishing: {script.source_notes}
              </p>
            )}

            <Button
              type="button"
              size="sm"
              disabled={savingScript}
              onClick={() => onSaveScript(draft)}
              className="rounded-lg bg-white/[0.06] text-white hover:bg-white/[0.12]"
            >
              {savingScript ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
              Save script
            </Button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <h2 className="font-heading text-[15px] font-semibold text-white">Video settings</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-[12px] text-slate-400">Format</Label>
            <Select value={project?.aspect_ratio || "9:16"} onValueChange={(v) => onUpdateProject({ aspect_ratio: v })}>
              <SelectTrigger className="mt-1 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                <SelectItem value="9:16">9:16 vertical</SelectItem>
                <SelectItem value="16:9">16:9 landscape</SelectItem>
                <SelectItem value="1:1">1:1 square</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-400">Duration</Label>
            <Select value={String(project?.duration || 30)} onValueChange={(v) => onUpdateProject({ duration: Number(v) })}>
              <SelectTrigger className="mt-1 border-white/10 bg-[#070B18] text-white">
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
            <Label className="text-[12px] text-slate-400">Voice</Label>
            <Select value={project?.voice || "river"} onValueChange={(v) => onUpdateProject({ voice: v })}>
              <SelectTrigger className="mt-1 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {VOICES.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-400">Visual style</Label>
            <Select value={project?.style || "Faceless documentary"} onValueChange={(v) => onUpdateProject({ style: v })}>
              <SelectTrigger className="mt-1 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {STYLES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-400">Background music</Label>
            <Select value={project?.music || "None"} onValueChange={(v) => onUpdateProject({ music: v })}>
              <SelectTrigger className="mt-1 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {MUSIC.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-400">Brand colour</Label>
            <div className="mt-1 flex h-10 items-center gap-2 rounded-md border border-white/10 bg-[#070B18] px-2">
              <input
                type="color"
                value={project?.brand_color || "#8B5CF6"}
                onChange={(e) => onUpdateProject({ brand_color: e.target.value })}
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <span className="text-[12px] text-slate-400">{project?.brand_color || "#8B5CF6"}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between rounded-lg border border-white/[0.07] px-3 py-2">
            <div>
              <p className="text-[12px] text-white">Subtitles</p>
              <p className="text-[12px] text-slate-500">Burn the narration in as captions</p>
            </div>
            <Switch checked={!!project?.subtitles} onCheckedChange={(v) => onUpdateProject({ subtitles: v })} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-white/[0.07] px-3 py-2">
            <div>
              <p className="text-[12px] text-white">Logo watermark</p>
              <p className="text-[12px] text-slate-500">Small brand mark in the corner</p>
            </div>
            <Switch checked={!!project?.watermark} onCheckedChange={(v) => onUpdateProject({ watermark: v })} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-[15px] font-semibold text-white">Caption and hashtags</h2>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={generatingCaption}
            onClick={onGenerateCaption}
            className="min-h-11 rounded-md px-2 text-[12px] text-brand hover:bg-brand/10"
          >
            {generatingCaption ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Sparkles className="mr-1 h-3 w-3" />}
            Generate
          </Button>
        </div>
        <Textarea
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write or generate a caption for Reels and Shorts"
          className="mt-2 border-white/10 bg-[#070B18] text-[12.5px] text-white placeholder:text-slate-600"
        />
        <Input
          value={project?.hashtags || ""}
          onChange={(e) => onUpdateProject({ hashtags: e.target.value })}
          placeholder="#hashtags"
          className="mt-2 border-white/10 bg-[#070B18] text-[12px] text-white placeholder:text-slate-600"
        />
        <Button
          type="button"
          size="sm"
          onClick={() => onUpdateProject({ caption })}
          className="mt-2 rounded-lg bg-white/[0.06] text-white hover:bg-white/[0.12]"
        >
          <Wand2 className="mr-1.5 h-3.5 w-3.5" /> Save caption
        </Button>
      </section>
    </div>
  );
}