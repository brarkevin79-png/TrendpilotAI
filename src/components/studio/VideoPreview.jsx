import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Film, Pause, Play, Volume2 } from "lucide-react";
import { Image } from "@/components/ui/image";
import { LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/components/studio/durations";

export default function VideoPreview({ project, scenes }) {
  const [index, setIndex] = useState(0);
  const [partIndex, setPartIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  const safeScenes = scenes || [];
  const current = safeScenes[index];
  const parts = project?.narration_parts?.length
    ? project.narration_parts
    : project?.narration_url
      ? [project.narration_url]
      : [];
  const audioSrc = parts[Math.min(partIndex, Math.max(0, parts.length - 1))];

  useEffect(() => {
    setIndex(0);
    setPartIndex(0);
    setPlaying(false);
  }, [safeScenes.length, project?.id]);

  // A long narration arrives in parts: keep them playing one after another.
  useEffect(() => {
    if (!playing || !audioRef.current || !audioSrc) return;
    audioRef.current.play().catch(() => {});
  }, [playing, partIndex, audioSrc]);

  useEffect(() => {
    if (!playing) return;
    const ms = Math.max(2000, (current?.duration || 5) * 1000);
    const timer = setTimeout(() => {
      if (index < safeScenes.length - 1) setIndex((i) => i + 1);
      else setPlaying(false);
    }, ms);
    return () => clearTimeout(timer);
  }, [playing, index, current?.duration, safeScenes.length]);

  const toggle = () => {
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    if (!safeScenes.length) return;
    if (index === safeScenes.length - 1) setIndex(0);
    setPartIndex(0);
    setPlaying(true);
  };

  const aspectClass =
    project?.aspect_ratio === "16:9" ? "aspect-video" : project?.aspect_ratio === "1:1" ? "aspect-square" : "aspect-[9/16]";

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Preview</p>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">
          {project?.aspect_ratio || "9:16"} · {formatDuration(project?.duration || 30)}
        </span>
      </div>

      <div className={`relative mt-3 w-full overflow-hidden rounded-xl border border-white/10 bg-[#05070F] ${aspectClass}`}>
        {current?.clip_url ? (
          <video
            key={current.clip_url}
            src={current.clip_url}
            className="h-full w-full object-cover"
            autoPlay={playing}
            muted
            loop
            playsInline
          />
        ) : current?.image_url ? (
          <Image src={current.image_url} alt={current?.text || "Scene"} className="h-full w-full" fittingType="fill" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#241354] to-[#0A1830] px-5 text-center">
            <Film className="h-6 w-6 text-white/40" />
            <p className="text-[12px] leading-relaxed text-white/50">
              {safeScenes.length ? "Generate an image for this scene" : "Plan scenes to build your storyboard"}
            </p>
          </div>
        )}

        {project?.subtitles && current?.text && (
          <div className="absolute inset-x-3 bottom-3 rounded-lg bg-black/55 px-3 py-2 backdrop-blur-sm">
            <p className="selectable-text line-clamp-3 text-center text-[12.5px] font-medium leading-snug text-white">{current.text}</p>
          </div>
        )}

        {project?.watermark && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/40 px-1.5 py-1">
            <LogoMark className="h-3.5 w-3.5 rounded-[4px]" />
            <span className="text-[8px] font-medium uppercase tracking-wide text-white/70">watermark</span>
          </span>
        )}

        {!safeScenes.length && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
            <div className="h-full w-0 bg-brand" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={toggle}
          disabled={!safeScenes.length}
          className="h-11 w-11 rounded-full bg-white p-0 text-slate-900 hover:bg-white/90"
          aria-label={playing ? "Pause preview" : "Play preview"}
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 disabled:opacity-30"
          aria-label="Previous scene"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(safeScenes.length - 1, i + 1))}
          disabled={index >= safeScenes.length - 1}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 disabled:opacity-30"
          aria-label="Next scene"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="flex flex-1 gap-1">
          {safeScenes.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-1 flex-1 rounded-full transition-colors ${i === index ? "bg-brand" : "bg-white/15"}`}
              aria-label={`Scene ${i + 1}`}
            />
          ))}
        </div>

        {audioSrc ? (
          <a
            href={audioSrc}
            target="_blank"
            rel="noreferrer noopener"
            download
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[12px] text-slate-300 hover:bg-white/[0.06]"
          >
            <Download className="h-3 w-3" /> MP3{parts.length > 1 ? ` ${partIndex + 1}/${parts.length}` : ""}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[12px] text-slate-500">
            <Volume2 className="h-3 w-3" /> no audio
          </span>
        )}
      </div>

      {audioSrc && (
        <audio
          ref={audioRef}
          src={audioSrc}
          preload="none"
          className="hidden"
          onEnded={() => setPartIndex((i) => Math.min(parts.length - 1, i + 1))}
        />
      )}

      <p className="mt-3 text-[12px] leading-relaxed text-slate-600">
        Live browser preview composed from your scene assets and AI narration. Save the MP4 clips, stills and narration
        from the export section below to post manually.
      </p>
    </div>
  );
}