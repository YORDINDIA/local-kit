// @main-thread
// Camera and microphone permission is requested only inside run().
import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, round, bool } from "../utilities/helpers/core";
import { detectCodecs } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera capture is not available in this browser. Use HTTPS or localhost.");
  const o = input.options ?? {};
  const codecs = detectCodecs();
  if (!codecs.preferred) throw new Error("No video codec is available for recording in this browser.");
  ctx.onProgress?.(0, "Waiting for camera permission");
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: num(o, "width", 1280) }, height: { ideal: num(o, "height", 720) } }, audio: bool(o, "audio", true) });
  try {
    const recorder = new MediaRecorder(stream, { mimeType: codecs.preferred, videoBitsPerSecond: num(o, "bitrate", 3e6) });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    const countdown = Math.max(0, num(o, "countdown", 0));
    for (let i = countdown; i > 0; i -= 1) {
      if (ctx.signal.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
      ctx.onProgress?.((countdown - i) / Math.max(1, countdown), `Starting in ${i}`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    const limitMs = Math.max(1000, num(o, "seconds", 10) * 1000);
    recorder.start(250);
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (ctx.signal.aborted || performance.now() - started >= limitMs || recorder.state !== "recording") { resolve(); return; }
        ctx.onProgress?.(Math.min(1, (performance.now() - started) / limitMs), "Recording webcam");
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (recorder.state === "recording") recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: codecs.preferred });
    if (!blob.size) throw new Error("No frames were captured.");
    const ext = codecs.preferred.includes("mp4") ? "mp4" : "webm";
    return { files: [{ name: `webcam-recording.${ext}`, blob }], preview: { kind: "video", data: URL.createObjectURL(blob), mime: codecs.preferred, caption: "Webcam recording" }, json: { mimeType: codecs.preferred, bytes: blob.size, seconds: round((performance.now() - started) / 1000, 2), audio: bool(o, "audio", true) } };
  } finally { stream.getTracks().forEach((track) => track.stop()); }
});
export default impl;
