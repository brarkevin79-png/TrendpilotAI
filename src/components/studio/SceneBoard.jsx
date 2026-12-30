import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, RefreshCw, Sparkles, Video } from "lucide-react";
import { generateSceneImage, animateScene } from "@/lib/ai-fns";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";

export default function SceneBoard({ projectId, scenes, autoFill = 0 }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState({});
  const [batch, setBatch] = useState(null);

  const setStatus = (id, value) => setBusy((b) => ({ ...b, [id]: value }));

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["scenes", projectId] });
    queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
  };

  const image = useMutation({
    mutationFn: (sceneId) => generateSceneImage({ data: { sceneId } }),
    onMutate: (sceneId) => setStatus(sceneId, "image"),
    onSettled: (_d, _e, sceneId) => {
      setStatus(sceneId, null);
      invalidate();
    },
  });

  const clip = useMutation({
    mutationFn: (sceneId) => animateScene({ data: { sceneId } }),
    onMutate: (sceneId) => setStatus(sceneId, "clip"),
    onSettled: (_d, _e, sceneId) => {
      setStatus(sceneId, null);
      invalidate();
    },
  });

  // Runs scene by scene so every visual is tied to its own narration and the
  // board updates as each one lands.
  const runBatch = async (mode) => {
    const pending = scenes.filter((s) => (mode === "image" ? !s.image_url : !s.clip_url));
    if (!pending.length || batch) return;
    setBatch({ mode, done: 0, total: pending.length });
    for (const scene of pending) {
      setStatus(scene.id, mode);
      try {
        if (mode === "image") await image.mutateAsync(scene.id);
        else await clip.mutateAsync(scene.id);
      } catch {
        // the error banner below reports it; keep going with the remaining scenes
      }
      setStatus(scene.id, null);
      setBatch((b) => (b ? { ...b, done: b.done + 1 } : b));
    }
    setBatch(null);
  };

  // A freshly planned storyboard fills its visuals straight away.
  const lastAuto = useRef(0);
  useEffect(() => {
    if (!autoFill || autoFill === lastAuto.current) return;
    if (!scenes.some((s) => !s.image_url && !s.clip_url)) return;
    lastAuto.current = autoFill;
    runBatch("image");
  }, [autoFill, scenes]);

  const missing = scenes.filter((s) => !s.image_url && !s.clip_url).length;
  const busyText = batch
    ? batch.mode === "image"
      ? `Generating images ${batch.done + 1}/${batch.total}…`
      : `Rendering clips ${batch.done + 1}/${batch.total}…`
    : "";

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-[15px] font-semibold text-white">Storyboard</h2>
          <p className="text-[12px] text-slate-500">
            Visuals follow the script: the people, era, places and events it names.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {busyText && <span className="text-[12px] text-slate-400">{busyText}</span>}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!!batch || !scenes.length || !missing}
            onClick={() => runBatch("image")}
            className="min-h-11 rounded-md px-2 text-[12px] text-brand hover:bg-brand/10"
          >
            <Sparkles className="mr-1 h-3 w-3" /> Fill all images
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!!batch || !scenes.length}
            onClick={() => runBatch("clip")}
            className="min-h-11 rounded-md px-2 text-[12px] text-slate-300 hover:bg-white/[0.06]"
          >
            <Video className="mr-1 h-3 w-3" /> Animate all
          </Button>
        </div>
      </div>

      {(image.isError || clip.isError) && (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
          {(image.error || clip.error)?.message || "Generation failed. Please try again."}
        </p>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {scenes.map((scene, i) => {
          const state = busy[scene.id];
          return (
            <div key={scene.id} className="flex flex-col rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Scene {i + 1}</span>
                <span className="text-[12px] text-slate-600">{scene.duration || 5}s</span>
              </div>

              <div className="relative mt-2 aspect-[9/16] max-h-56 w-full overflow-hidden rounded-lg bg-gradient-to-br from-[#1B1140] to-[#08182B]">
                {scene.clip_url ? (
                  <video src={scene.clip_url} className="h-full w-full object-cover" muted loop playsInline autoPlay />
                ) : scene.image_url ? (
                  <Image src={scene.image_url} alt={`Scene ${i + 1}`} className="h-full w-full" fittingType="fill" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ImagePlus className="h-6 w-6 text-white/25" />
                  </div>
                )}
                {state && (
                  <div className="absolute inset-0 grid place-items-center bg-black/60">
                    <div className="text-center">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-brand" />
                      <p className="mt-1.5 text-[12px] text-white">
                        {state === "clip" ? "Rendering 6s clip…" : "Generating image…"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-slate-300">{scene.text}</p>
              <p className="mt-1.5 line-clamp-2 text-[12px] italic leading-relaxed text-slate-600">{scene.visual_prompt}</p>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!!state || !!batch}
                  onClick={() => image.mutate(scene.id)}
                  className="min-h-11 rounded-md px-2 text-[12px] text-brand hover:bg-brand/10"
                >
                  {scene.image_url ? <RefreshCw className="mr-1 h-3 w-3" /> : <Sparkles className="mr-1 h-3 w-3" />}
                  {scene.image_url ? "Regenerate" : "Image"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!!state || !!batch}
                  onClick={() => clip.mutate(scene.id)}
                  className="min-h-11 rounded-md px-2 text-[12px] text-slate-300 hover:bg-white/[0.06]"
                >
                  <Video className="mr-1 h-3 w-3" />
                  {scene.clip_url ? "Re-animate" : "Animate 6s"}
                </Button>
                {scene.clip_url && (
                  <a
                    href={scene.clip_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    download
                    className="ml-auto self-center text-[12px] text-slate-500 hover:text-white"
                  >
                    Download clip
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}