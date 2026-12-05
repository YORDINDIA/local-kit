import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { qualityBitrate, wantsMp4, mp4Result, optionalNumber, mp4Transform } from "./helpers/mp4-output";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  if (wantsMp4(o)) {
    const probe = await loadVideo(file, ctx.signal);
    const request = { startSeconds: optionalNumber(o, "start"), endSeconds: optionalNumber(o, "end"), width: Math.round(num(o, "width", probe.width)), height: Math.round(num(o, "height", probe.height)), frameRate: num(o, "fps", 30), bitrate: qualityBitrate(o) };
    releaseVideo(probe);
    return mp4Result(file, "converted.mp4", request, ctx, { requestedFormat: "mp4" });
  }
  const preferMp4 = str(o, "format", "webm") === "mp4";
  const codecs = assertEncodable(preferMp4);
  const mimeType = codecs.preferred;
  const source = await loadVideo(file, ctx.signal);
  const width = Math.round(num(o, "width", source.width));
  const height = Math.round(num(o, "height", source.height));
  releaseVideo(source);
  const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 30), mimeType, bitrate: qualityBitrate(o), signal: ctx.signal, onProgress: ctx.onProgress });
  const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
  return { files: [{ name: `converted.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { requestedFormat: str(o, "format", "webm"), mimeType: result.mimeType, codecSupport: codecs, bytes: result.blob.size }, notice: codecs.webmVP9 || codecs.mp4H264 ? undefined : "No preferred codec was reported; MediaRecorder fell back to a browser default." };
});
export default impl;
