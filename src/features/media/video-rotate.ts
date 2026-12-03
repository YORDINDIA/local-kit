import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const angle = num(o, "angle", 90) as 0 | 90 | 180 | 270;
  const source = await loadVideo(file, ctx.signal);
  const swap = angle === 90 || angle === 270;
  const width = Math.round(swap ? source.height : source.width);
  const height = Math.round(swap ? source.width : source.height);
  releaseVideo(source);
  const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 30), rotate: angle, flipH: bool(o, "flipH"), flipV: bool(o, "flipV"), signal: ctx.signal, onProgress: ctx.onProgress });
  const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `rotated-${angle}.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { angle, flipH: bool(o, "flipH"), flipV: bool(o, "flipV"), width, height, mimeType: result.mimeType } };
});
export default impl;
