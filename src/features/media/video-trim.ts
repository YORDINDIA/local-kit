import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { qualityBitrate, wantsMp4, mp4Result, optionalNumber, mp4Transform } from "./helpers/mp4-output";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  const start = Math.max(0, Math.min(num(o, "start", 0), source.duration - 0.01));
  const end = Math.max(start + 0.01, Math.min(num(o, "end", source.duration), source.duration));
  releaseVideo(source);
  if (wantsMp4(o)) return mp4Result(file, "trimmed.mp4", { startSeconds: start, endSeconds: end, width: Math.round(num(o, "width", source.width)), height: Math.round(num(o, "height", source.height)), frameRate: Math.max(1, Math.min(60, num(o, "fps", 30))), bitrate: qualityBitrate(o, 5e6) }, ctx, { start, end, duration: round(end - start, 4) });
  const result = await reencodeVideo(file, { start, end, width: Math.round(num(o, "width", source.width)), height: Math.round(num(o, "height", source.height)), fps: Math.max(1, Math.min(60, num(o, "fps", 30))), bitrate: qualityBitrate(o, 5e6), mimeType: str(o, "mimeType", ""), signal: ctx.signal, onProgress: ctx.onProgress });
  const extension = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `trimmed.${extension}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType, caption: `${start.toFixed(2)}s → ${end.toFixed(2)}s` }, json: { start, end, duration: round(end - start, 4), mimeType: result.mimeType, codec: result.codec }, notice: "Real-time canvas re-encode; the output contains video only." };
});
export default impl;
