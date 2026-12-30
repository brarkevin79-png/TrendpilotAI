// Combines a project's scene clips into one downloadable video, in the browser.
// Each clip plays in scene order into a canvas, which is recorded together with
// the project's narration audio.

const SIZES = {
  "9:16": [720, 1280],
  "16:9": [1280, 720],
  "1:1": [900, 900],
};

const MIME_CANDIDATES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

const VIDEO_BITRATE = 2500000;

export function pickMimeType() {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") return null;
  return MIME_CANDIDATES.find((type) => window.MediaRecorder.isTypeSupported(type)) || "";
}

export const extensionFor = (mimeType) => ((mimeType || "").includes("mp4") ? "mp4" : "webm");

function once(el, event, timeoutMs) {
  return new Promise((resolve, reject) => {
    const done = (fn) => (arg) => {
      clearTimeout(timer);
      el.removeEventListener(event, onOk);
      el.removeEventListener("error", onFail);
      fn(arg);
    };
    const onOk = done(resolve);
    const onFail = done(() => reject(new Error("A clip could not be loaded.")));
    const timer = setTimeout(() => onFail(), timeoutMs);
    el.addEventListener(event, onOk, { once: true });
    el.addEventListener("error", onFail, { once: true });
  });
}

function drawCover(ctx, video, width, height) {
  const vw = video.videoWidth || width;
  const vh = video.videoHeight || height;
  const scale = Math.max(width / vw, height / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  ctx.drawImage(video, (width - dw) / 2, (height - dh) / 2, dw, dh);
}

export async function combineClips({ scenes, aspectRatio = "9:16", narrationParts = [], onProgress }) {
  const clips = (scenes || []).filter((scene) => scene.clip_url);
  if (!clips.length) throw new Error("Animate at least one scene into a clip first.");

  const mimeType = pickMimeType();
  if (!mimeType) throw new Error("This browser cannot combine video. Try Chrome, Edge or Safari.");

  const [width, height] = SIZES[aspectRatio] || SIZES["9:16"];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  const stream = canvas.captureStream(30);

  let audioCtx = null;
  let audioEl = null;
  if (narrationParts.length) {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtor();
      const destination = audioCtx.createMediaStreamDestination();
      audioEl = new Audio();
      audioEl.crossOrigin = "anonymous";
      audioEl.preload = "auto";
      audioCtx.createMediaElementSource(audioEl).connect(destination);
      destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    } catch {
      audioEl = null;
    }
  }

  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.playsInline = true;
  video.muted = true;
  video.preload = "auto";
  video.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.appendChild(video);

  const chunks = [];
  const recorder = new window.MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: VIDEO_BITRATE,
    ...(audioEl ? { audioBitsPerSecond: 128000 } : {}),
  });
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size) chunks.push(event.data);
  };
  const stopped = new Promise((resolve) => {
    recorder.onstop = resolve;
  });

  recorder.start(1000);

  let narrationIndex = 0;
  const playNarration = () => {
    if (!audioEl || narrationIndex >= narrationParts.length) return;
    audioEl.src = narrationParts[narrationIndex];
    audioEl.play().catch(() => {});
  };
  if (audioEl) {
    audioCtx.resume().catch(() => {});
    audioEl.addEventListener("ended", () => {
      narrationIndex += 1;
      playNarration();
    });
    playNarration();
  }

  const total = clips.length;
  try {
    for (let i = 0; i < total; i += 1) {
      onProgress?.({ index: i, total, percent: Math.round((i / total) * 100) });
      video.src = clips[i].clip_url;
      video.load();
      await once(video, "loadeddata", 20000);
      await video.play();
      await new Promise((resolve) => {
        let raf = 0;
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          cancelAnimationFrame(raf);
          clearTimeout(guard);
          drawCover(ctx, video, width, height);
          resolve();
        };
        const guard = setTimeout(finish, Math.ceil((video.duration || 10) * 1000) + 8000);
        const step = () => {
          if (finished) return;
          if (video.ended) {
            finish();
            return;
          }
          drawCover(ctx, video, width, height);
          raf = requestAnimationFrame(step);
        };
        video.addEventListener("ended", finish, { once: true });
        step();
      });
      video.pause();
    }
    onProgress?.({ index: total, total, percent: 100 });
  } finally {
    if (audioEl) {
      audioEl.pause();
      audioEl.removeAttribute("src");
    }
    if (audioCtx) audioCtx.close().catch(() => {});
    video.removeAttribute("src");
    video.remove();
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());
  }

  const type = mimeType.split(";")[0];
  return { blob: new Blob(chunks, { type }), mimeType: type, extension: extensionFor(type) };
}