import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  const scale = Math.max(0.1, Math.min(1, num(o, "scale", 0.75)));
  const width = Math.round(source.width * scale); const height = Math.round(source.height * scale);
  releaseVideo(source);
  const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 24), bitrate: num(o, "bitrate", 1.5e6), signal: ctx.signal, onProgress: ctx.onProgress });
  const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `compressed.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { originalBytes: file.size, outputBytes: result.blob.size, reductionPercent: round((1 - result.blob.size / Math.max(1, file.size)) * 100, 2), width, height, bitrate: num(o, "bitrate", 1.5e6), mimeType: result.mimeType } };
});
export default impl;
