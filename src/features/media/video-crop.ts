import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { qualityBitrate, wantsMp4, mp4Result, optionalNumber, mp4Transform } from "./helpers/mp4-output";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const preset = str(o, "preset", "1:1");
  const ratios: Record<string, number> = { "1:1": 1, "9:16": 9 / 16, "4:5": 4 / 5, "16:9": 16 / 9 };
  const ratio = ratios[preset] ?? 1;
  const source = await loadVideo(file, ctx.signal);
  const iw = source.width; const ih = source.height;
  releaseVideo(source);
  let cropW = iw; let cropH = iw / ratio;
  if (cropH > ih) { cropH = ih; cropW = ih * ratio; }
  const crop = { x: (iw - cropW) / (2 * iw), y: (ih - cropH) / (2 * ih), w: cropW / iw, h: cropH / ih };
  const width = Math.max(2, Math.round(num(o, "width", cropW)));
  const height = Math.max(2, Math.round(num(o, "height", cropH)));
  if (wantsMp4(o)) return mp4Result(file, `crop-${preset.replace(":", "-")}.mp4`, { startSeconds: optionalNumber(o, "start"), endSeconds: optionalNumber(o, "end"), width, height, frameRate: num(o, "fps", 30), bitrate: qualityBitrate(o), crop: { left: Math.round((iw - cropW) / 2), top: Math.round((ih - cropH) / 2), width: Math.round(cropW), height: Math.round(cropH) } }, ctx, { preset, ratio, width, height });
  const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 30), crop, bitrate: qualityBitrate(o), signal: ctx.signal, onProgress: ctx.onProgress });
  const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `crop-${preset.replace(":", "-")}.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { preset, ratio, crop, width, height, mimeType: result.mimeType } };
});
export default impl;
