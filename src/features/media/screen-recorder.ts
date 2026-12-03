// @main-thread
import alias_0 from "./webcam-recorder";
import alias_1 from "./voice-recorder";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "webcam-recorder": alias_0,
  "voice-recorder": alias_1,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

// Screen capture permission is requested only inside run().
import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, round } from "../utilities/helpers/core";
import { detectCodecs } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("Screen capture is not available in this browser. Use Chrome, Edge or Firefox over HTTPS.");
  const o = input.options ?? {};
  const codecs = detectCodecs();
  const mimeType = codecs.preferred;
  if (!mimeType) throw new Error("No video codec is available for recording in this browser.");
  ctx.onProgress?.(0, "Waiting for screen permission");
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: boolAudio(o) });
  try {
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: num(o, "bitrate", 4e6) });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve, reject) => {
      recorder.onstop = () => resolve();
      recorder.onerror = () => reject(new Error("The screen recorder failed."));
    });
    stream.getVideoTracks()[0]?.addEventListener("ended", () => { if (recorder.state === "recording") recorder.stop(); }, { once: true });
    const limitMs = Math.max(1000, num(o, "seconds", 15) * 1000);
    recorder.start(250);
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (ctx.signal.aborted || performance.now() - started >= limitMs || recorder.state !== "recording") { resolve(); return; }
        ctx.onProgress?.(Math.min(1, (performance.now() - started) / limitMs), "Recording screen");
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (recorder.state === "recording") recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size) throw new Error("No frames were captured.");
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    return { files: [{ name: `screen-recording.${ext}`, blob }], preview: { kind: "video", data: URL.createObjectURL(blob), mime: mimeType, caption: "Screen recording" }, json: { mimeType, bytes: blob.size, seconds: round((performance.now() - started) / 1000, 2), codecSupport: codecs }, notice: "Captured through getDisplayMedia. No data left this device." };
  } finally { stream.getTracks().forEach((track) => track.stop()); }
});

function boolAudio(o: Record<string, unknown>): boolean { return o.audio === undefined ? true : Boolean(o.audio); }
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
