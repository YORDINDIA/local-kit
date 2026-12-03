import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  const width = Math.round(num(o, "width", source.width / 2));
  const height = Math.round(num(o, "height", (source.height * width) / Math.max(1, source.width)));
  releaseVideo(source);
  const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 30), signal: ctx.signal, onProgress: ctx.onProgress });
  const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `resized-${width}x${height}.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { width, height, mimeType: result.mimeType } };
});
export default impl;
