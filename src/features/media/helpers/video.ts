// Video helpers. DOM objects are created only inside functions.
import type { ToolRunContext } from "../../../core/types";

export interface VideoSource {
  video: HTMLVideoElement;
  url: string;
  duration: number;
  width: number;
  height: number;
}

/**
 * Returns the media duration. MediaRecorder WebM files carry no Duration element,
 * so video.duration is Infinity or NaN until the element seeks to the end.
 * Finite durations return at once. Otherwise: seek far past the end, wait for the
 * duration to resolve (5 s timeout), then seek back to 0 (5 s timeout).
 */
const SEEK_WAIT_MS = 5000;

async function readDuration(video: HTMLVideoElement, signal?: AbortSignal): Promise<number> {
  if (Number.isFinite(video.duration)) return video.duration;
  if (signal?.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
  await new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      video.removeEventListener("durationchange", check);
      video.removeEventListener("timeupdate", check);
      resolve();
    };
    const check = () => { if (Number.isFinite(video.duration)) finish(); };
    const timer = setTimeout(finish, SEEK_WAIT_MS);
    video.addEventListener("durationchange", check);
    video.addEventListener("timeupdate", check);
    video.currentTime = 1e101;
  });
  const duration = video.duration;
  await new Promise<void>((resolve) => {
    const finish = () => { clearTimeout(timer); video.removeEventListener("seeked", finish); resolve(); };
    const timer = setTimeout(finish, SEEK_WAIT_MS);
    video.addEventListener("seeked", finish);
    video.currentTime = 0;
  });
  return duration;
}
export async function loadVideo(file: File, signal?: AbortSignal): Promise<VideoSource> {
  if (typeof document === "undefined" || typeof HTMLVideoElement === "undefined") {
    throw new Error("Video tools need a browser document.");
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        video.removeEventListener("loadedmetadata", done);
        video.removeEventListener("error", failed);
        signal?.removeEventListener("abort", cancelled);
      };
      const done = () => { cleanup(); resolve(); };
      const failed = () => { cleanup(); reject(new Error(`This browser could not open ${file.name || "the video"}. Try MP4 (H.264) or WebM.`)); };
      const cancelled = () => { cleanup(); reject(new DOMException("The operation was cancelled.", "AbortError")); };
      signal?.addEventListener("abort", cancelled, { once: true });
      video.addEventListener("loadedmetadata", done, { once: true });
      video.addEventListener("error", failed, { once: true });
      if (signal?.aborted) cancelled();
    });
    const duration = await readDuration(video, signal);
    if (!Number.isFinite(duration) || duration <= 0) throw new Error("The video has no readable duration.");
    return { video, url, duration, width: video.videoWidth, height: video.videoHeight };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function releaseVideo(source: VideoSource): void {
  source.video.pause();
  source.video.removeAttribute("src");
  source.video.load();
  URL.revokeObjectURL(source.url);
}

export async function seekVideo(video: HTMLVideoElement, time: number, signal?: AbortSignal): Promise<void> {
  const target = Math.max(0, time);
  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("seeked", done);
      video.removeEventListener("error", failed);
      signal?.removeEventListener("abort", cancelled);
    };
    const done = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error("Video seek failed.")); };
    const cancelled = () => { cleanup(); reject(new DOMException("The operation was cancelled.", "AbortError")); };
    signal?.addEventListener("abort", cancelled, { once: true });
    video.addEventListener("seeked", done, { once: true });
    video.addEventListener("error", failed, { once: true });
    try { video.currentTime = target; } catch (error) { cleanup(); reject(error); }
    if (signal?.aborted) cancelled();
  });
}

export function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function drawFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  transform?: { crop?: { x: number; y: number; w: number; h: number }; rotate?: 0 | 90 | 180 | 270; flipH?: boolean; flipV?: boolean },
): void {
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas 2D is not available.");
  const crop = transform?.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const sx = video.videoWidth * crop.x;
  const sy = video.videoHeight * crop.y;
  const sw = Math.max(1, video.videoWidth * crop.w);
  const sh = Math.max(1, video.videoHeight * crop.h);
  const angle = transform?.rotate ?? 0;
  const swap = angle === 90 || angle === 270;
  g.save();
  g.translate(canvas.width / 2, canvas.height / 2);
  g.rotate((angle * Math.PI) / 180);
  if (transform?.flipH) g.scale(-1, 1);
  if (transform?.flipV) g.scale(1, -1);
  const dw = swap ? canvas.height : canvas.width;
  const dh = swap ? canvas.width : canvas.height;
  g.drawImage(video, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
  g.restore();
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png", quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas encoding failed."))), type, quality);
  });
}

export interface CodecReport {
  mediaRecorder: boolean;
  webmVP8: boolean;
  webmVP9: boolean;
  webmAV1: boolean;
  mp4H264: boolean;
  webCodecs: boolean;
  preferred: string;
  fallback: string;
}

const CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4",
];

export function detectCodecs(preferMp4 = false): CodecReport {
  const supported = typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function"
    ? CANDIDATES.filter((type) => MediaRecorder.isTypeSupported(type))
    : [];
  const has = (fragment: string) => supported.some((type) => type.toLowerCase().includes(fragment));
  const webm = supported.filter((type) => type.startsWith("video/webm"));
  const mp4 = supported.filter((type) => type.startsWith("video/mp4"));
  const preferred = (preferMp4 ? [...mp4, ...webm] : [...webm, ...mp4])[0] ?? "";
  return {
    mediaRecorder: typeof MediaRecorder !== "undefined",
    webmVP8: has("vp8"),
    webmVP9: has("vp9"),
    webmAV1: has("av1"),
    mp4H264: has("avc1") || has("h264"),
    webCodecs: typeof (globalThis as unknown as { VideoEncoder?: unknown }).VideoEncoder !== "undefined",
    preferred,
    fallback: preferred === "" ? "" : (preferMp4 ? [...webm, ...mp4][0] ?? "" : [...mp4, ...webm][0] ?? ""),
  };
}

export function assertEncodable(preferMp4 = false): CodecReport {
  const report = detectCodecs(preferMp4);
  if (!report.mediaRecorder || !report.preferred) {
    throw new Error("This browser cannot encode video with MediaRecorder. Chrome or Edge with WebM/H.264 support is required. No file was produced.");
  }
  return report;
}

export interface ReencodeOptions {
  start: number;
  end: number;
  width: number;
  height: number;
  fps: number;
  bitrate?: number;
  speed?: number;
  mimeType?: string;
  crop?: { x: number; y: number; w: number; h: number };
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  signal?: AbortSignal;
  onProgress?: (value: number, label?: string) => void;
  audioTrack?: MediaStreamTrack;
}

/** Real-time canvas re-encode. The output has no audio track unless added by the caller. */
export async function reencodeVideo(file: File, o: ReencodeOptions): Promise<{ blob: Blob; mimeType: string; codec: CodecReport }> {
  const codec = assertEncodable(o.mimeType?.startsWith("video/mp4") ?? false);
  const mimeType = o.mimeType || codec.preferred;
  if (o.mimeType && !detectCodecs(o.mimeType.startsWith("video/mp4")).preferred.includes(o.mimeType.split(";")[0])) {
    // Keep going: MediaRecorder may still accept the exact type; surface the error below if not.
  }
  const source = await loadVideo(file, o.signal);
  const canvas = canvasOf(o.width, o.height);
  const g = canvas.getContext("2d");
  if (!g) { releaseVideo(source); throw new Error("Canvas 2D is not available."); }
  const stream = canvas.captureStream(Math.max(1, Math.min(60, o.fps)));
  if (o.audioTrack) stream.addTrack(o.audioTrack);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: o.bitrate ?? 4_000_000 });
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    releaseVideo(source);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`MediaRecorder cannot use "${mimeType}". ${detail} Try WebM (VP8/VP9) instead.`);
  }
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
  const speed = Math.max(0.25, Math.min(4, o.speed ?? 1));
  const start = Math.max(0, Math.min(o.start, source.duration - 0.01));
  const end = Math.max(start + 0.01, Math.min(o.end, source.duration));
  await seekVideo(source.video, start, o.signal);
  source.video.currentTime = start;
  source.video.playbackRate = speed;
  const finished = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("MediaRecorder stopped with an encoding error."));
  });
  recorder.start();
  await source.video.play().catch(() => undefined);
  const wallStart = performance.now();
  const span = (end - start) / speed;
  await new Promise<void>((resolve, reject) => {
    let done = false;
    const tick = () => {
      if (o.signal?.aborted) {
        done = true;
        try { recorder.stop(); } catch { /* already stopped */ }
        reject(new DOMException("The operation was cancelled.", "AbortError"));
        return;
      }
      const elapsed = (performance.now() - wallStart) / 1000;
      const t = start + elapsed * speed;
      if (t >= end || source.video.ended) {
        done = true;
        try { recorder.stop(); } catch { /* already stopped */ }
        resolve();
        return;
      }
      drawFrame(source.video, canvas, { crop: o.crop, rotate: o.rotate, flipH: o.flipH, flipV: o.flipV });
      o.onProgress?.(Math.min(1, elapsed / Math.max(0.001, span)), "Encoding frames");
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if (done) resolve();
  });
  await finished;
  source.video.pause();
  stream.getTracks().forEach((track) => track.stop());
  releaseVideo(source);
  if (chunks.length === 0 || chunks.reduce((sum, chunk) => sum + chunk.size, 0) === 0) {
    throw new Error("MediaRecorder produced no data. The selected codec is unavailable in this browser.");
  }
  return { blob: new Blob(chunks, { type: mimeType }), mimeType, codec };
}
