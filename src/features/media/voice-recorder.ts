// @main-thread
// Microphone permission is requested only inside run().
import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, round } from "../utilities/helpers/core";

const CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone capture is not available in this browser. Use HTTPS or localhost.");
  if (typeof MediaRecorder === "undefined") throw new Error("MediaRecorder is not available in this browser.");
  const o = input.options ?? {};
  const mimeType = CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error("This browser cannot encode microphone audio. No file was produced.");
  ctx.onProgress?.(0, "Waiting for microphone permission");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  try {
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    recorder.start(250);
    const limitMs = Math.max(1000, num(o, "seconds", 10) * 1000);
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (ctx.signal.aborted || performance.now() - started >= limitMs || recorder.state !== "recording") { resolve(); return; }
        ctx.onProgress?.(Math.min(1, (performance.now() - started) / limitMs), "Recording audio");
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (recorder.state === "recording") recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size) throw new Error("No audio was captured.");
    const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "m4a" : "webm";
    return { files: [{ name: `voice-recording.${ext}`, blob }], preview: { kind: "audio", data: URL.createObjectURL(blob), mime: mimeType, caption: "Voice recording" }, json: { mimeType, bytes: blob.size, seconds: round((performance.now() - started) / 1000, 2) } };
  } finally { stream.getTracks().forEach((track) => track.stop()); }
});
export default impl;
