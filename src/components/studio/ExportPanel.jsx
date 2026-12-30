import { useEffect, useState } from "react";
import { Check, Copy, Download, Film, FileVideo, Image as ImageIcon, Loader2, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { combineClips } from "@/lib/videoStitch";

const slugify = (value) =>
  (value || "video")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "video";

function saveTextFile(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ExportPanel({ project, scenes }) {
  const [copied, setCopied] = useState(false);
  const [combining, setCombining] = useState(false);
  const [progress, setProgress] = useState(null);
  const [combined, setCombined] = useState(null);
  const [error, setError] = useState("");

  const slug = slugify(project?.title);
  const clips = scenes.filter((s) => s.clip_url);
  const stills = scenes.filter((s) => s.image_url && !s.clip_url);
  const captionText = [project?.caption, project?.hashtags].filter(Boolean).join("\n\n");
  const narrationParts = project?.narration_parts?.length
    ? project.narration_parts
    : project?.narration_url
      ? [project.narration_url]
      : [];

  const ready = clips.length > 0 && clips.length === scenes.length;
  const status = !scenes.length
    ? "Plan scenes first"
    : ready
      ? "All clips ready"
      : `${clips.length} of ${scenes.length} clips ready`;

  const copyCaption = async () => {
    if (!captionText) return;
    await navigator.clipboard.writeText(captionText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => () => {
    if (combined?.url) URL.revokeObjectURL(combined.url);
  }, [combined]);

  const combine = async () => {
    setError("");
    setCombining(true);
    setProgress({ index: 0, total: clips.length, percent: 0 });
    try {
      const { blob, extension } = await combineClips({
        scenes,
        aspectRatio: project?.aspect_ratio,
        narrationParts,
        onProgress: setProgress,
      });
      setCombined({ url: URL.createObjectURL(blob), name: `${slug}-full.${extension}`, size: blob.size });
    } catch (e) {
      setError(e?.message || "Could not combine the clips.");
    } finally {
      setCombining(false);
      setProgress(null);
    }
  };

  const resetCombined = () => {
    if (combined?.url) URL.revokeObjectURL(combined.url);
    setCombined(null);
  };

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-[15px] font-semibold text-white">Export your finished files</h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Combine every clip into one finished video, or download the pieces to edit them elsewhere.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[12px] text-slate-300">
          {status}
        </span>
      </div>

      <div className="mt-3 rounded-xl border border-brand/25 bg-brand/[0.06] p-3">
        {combined ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-white">Your full video is ready</p>
              <span className="text-[12px] text-slate-400">{(combined.size / 1048576).toFixed(1)} MB</span>
            </div>
            <video
              src={combined.url}
              controls
              playsInline
              className="mx-auto w-full rounded-lg border border-white/10 bg-black"
              style={{
                aspectRatio: project?.aspect_ratio === "16:9" ? "16 / 9" : project?.aspect_ratio === "1:1" ? "1 / 1" : "9 / 16",
                maxHeight: 360,
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={combined.url}
                download={combined.name}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand px-3 text-[12.5px] font-semibold text-white hover:bg-brand/90"
              >
                <Download className="h-3.5 w-3.5" /> Download full video
              </a>
              <Button
                type="button"
                size="sm"
                onClick={resetCombined}
                className="min-h-11 rounded-lg bg-white/[0.06] px-3 text-[12px] text-white hover:bg-white/[0.12]"
              >
                Combine again
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white">Combine clips into one video</p>
              <p className="mt-0.5 text-[12px] text-slate-400">
                Stitches {clips.length ? `${clips.length} clip${clips.length === 1 ? "" : "s"}` : "your clips"} in scene
                order with your narration, then you download the finished file.
              </p>
            </div>
            <Button
              type="button"
              disabled={!clips.length || combining}
              onClick={combine}
              className="min-h-11 rounded-lg bg-brand px-3 text-[12.5px] font-semibold text-white hover:bg-brand/90"
            >
              {combining ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Film className="mr-1.5 h-3.5 w-3.5" />}
              {combining ? "Combining…" : "Combine clips"}
            </Button>
          </div>
        )}

        {combining && progress && (
          <div className="mt-2">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="mt-1 text-[12px] text-slate-400">
              Scene {Math.min(progress.index + 1, progress.total)} of {progress.total} · keep this screen open
            </p>
          </div>
        )}

        {error && <p className="mt-2 text-[12px] text-rose-300">{error}</p>}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {clips.map((scene, i) => (
          <div key={scene.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <FileVideo className="h-4 w-4 shrink-0 text-brand" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-white">Scene {scene.order ?? i + 1} clip</p>
              <p className="text-[12px] text-slate-500">{scene.duration || 6}s · MP4</p>
            </div>
            <a
              href={scene.clip_url}
              download={`${slug}-scene-${i + 1}.mp4`}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center gap-1 rounded-md bg-brand/20 px-2 text-[12px] font-medium text-brand hover:bg-brand/30"
            >
              <Download className="h-3 w-3" /> Download
            </a>
          </div>
        ))}

        {stills.map((scene, i) => (
          <div key={scene.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <ImageIcon className="h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-white">Scene {scene.order ?? i + 1} image</p>
              <p className="text-[12px] text-slate-500">Still only · animate it for an MP4 clip</p>
            </div>
            <a
              href={scene.image_url}
              download={`${slug}-scene-${i + 1}.jpg`}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center gap-1 rounded-md bg-white/[0.06] px-2 text-[12px] font-medium text-white hover:bg-white/[0.12]"
            >
              <Download className="h-3 w-3" /> Save
            </a>
          </div>
        ))}

        {narrationParts.map((url, i) => (
          <div key={url} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <Music className="h-4 w-4 shrink-0 text-brand2" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-white">
                Narration {narrationParts.length > 1 ? `part ${i + 1}` : "track"}
              </p>
              <p className="text-[12px] text-slate-500">MP3 · add it in your editor</p>
            </div>
            <a
              href={url}
              download={`${slug}-narration-${i + 1}.mp3`}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center gap-1 rounded-md bg-white/[0.06] px-2 text-[12px] font-medium text-white hover:bg-white/[0.12]"
            >
              <Download className="h-3 w-3" /> Save
            </a>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
        <Button
          type="button"
          size="sm"
          disabled={!captionText}
          onClick={copyCaption}
          className="min-h-11 rounded-lg bg-white/[0.06] px-2.5 text-[12px] text-white hover:bg-white/[0.12]"
        >
          {copied ? <Check className="mr-1 h-3 w-3 text-emerald-400" /> : <Copy className="mr-1 h-3 w-3" />}
          {copied ? "Caption copied" : "Copy caption"}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!captionText}
          onClick={() => saveTextFile(`${slug}-caption.txt`, captionText)}
          className="min-h-11 rounded-lg bg-white/[0.06] px-2.5 text-[12px] text-white hover:bg-white/[0.12]"
        >
          <Download className="mr-1 h-3 w-3" /> Caption file
        </Button>
        {!scenes.length && (
          <span className="inline-flex items-center gap-1 text-[12px] text-slate-500">
            <Loader2 className="h-3 w-3" /> Plan scenes in the studio to export clips.
          </span>
        )}
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-slate-600">
        Combining plays your clips in scene order in real time, so a project of a few clips takes about as long as the
        video itself, and keep this screen open until it finishes. Reels, Shorts and YouTube accept the finished file
        directly. If a save opens the file instead of downloading it, use your browser's save option on that page.
      </p>
    </section>
  );
}