import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";
import { encodeGif, canvasToFrame, decodeGifFrames } from "./helpers/gif";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  try {
    const start = Math.max(0, Math.min(num(o, "start", 0), source.duration - 0.01));
    const end = Math.max(start + 0.05, Math.min(num(o, "end", Math.min(source.duration, start + 3)), source.duration));
    const fps = Math.max(1, Math.min(30, num(o, "fps", 10)));
    const maxFrames = Math.max(1, Math.min(180, Math.round(num(o, "maxFrames", 60))));
    const width = Math.max(32, Math.min(640, num(o, "width", Math.min(480, source.width))));
    const height = Math.max(32, Math.round((width * source.height) / Math.max(1, source.width)));
    const canvas = canvasOf(width, height);
    const frames = [];
    const total = Math.min(maxFrames, Math.max(1, Math.round((end - start) * fps)));
    const delay = Math.max(20, Math.round(((end - start) / total) * 1000));
    for (let i = 0; i < total; i += 1) {
      const at = start + (i / total) * (end - start);
      await seekVideo(source.video, at, ctx.signal);
      drawFrame(source.video, canvas);
      frames.push(canvasToFrame(canvas, delay));
      ctx.onProgress?.(((i + 1) / total) * 0.7, `Frame ${i + 1}/${total}`);
      if (ctx.signal.aborted) break;
    }
    const gif = await encodeGif(frames, { colors: num(o, "colors", 128), repeat: num(o, "repeat", 0), ctx });
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}.gif`, blob: gif }], preview: { kind: "image", data: URL.createObjectURL(gif), mime: "image/gif", width, height, caption: `${total} frames at ${fps} fps` }, json: { start, end, fps, frames: total, width, height, delayMs: delay } };
  } finally { releaseVideo(source); }
});
export default impl;
