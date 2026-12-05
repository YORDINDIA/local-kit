import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";
import { zipSync } from "fflate";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  try {
    const mode = str(o, "mode", "interval");
    const times: number[] = mode === "times"
      ? str(o, "times", "0,1,2").split(",").map((value) => Number(value.trim())).filter((value) => Number.isFinite(value))
      : Array.from({ length: Math.max(1, Math.min(200, Math.round(num(o, "count", 10)))) }, (_, i) => (num(o, "start", 0) + i * num(o, "interval", 1)));
    const bounded = times.filter((time) => time >= 0 && time <= source.duration).slice(0, 200);
    if (!bounded.length) throw new Error("No requested times fall inside the video duration.");
    const canvas = canvasOf(source.width, source.height);
    const entries: Record<string, Uint8Array> = {};
    for (let i = 0; i < bounded.length; i += 1) {
      await seekVideo(source.video, bounded[i], ctx.signal);
      drawFrame(source.video, canvas);
      const blob = await canvasToBlob(canvas, "image/png");
      entries[`frame-${String(i + 1).padStart(3, "0")}-${bounded[i].toFixed(2)}s.png`] = new Uint8Array(await blob.arrayBuffer());
      ctx.onProgress?.((i + 1) / bounded.length, `Frame ${i + 1}/${bounded.length}`);
    }
    const zip = zipSync(entries, { level: 6 });
    const blob = new Blob([zip as BlobPart], { type: "application/zip" });
    // One frame: a PNG. Two or more frames: one ZIP of PNG files, plus the first frame as a PNG file.
    // The PNG file lets a PNG export find a source. The preview is an object URL string, which exports cannot read.
    const frameNames = Object.keys(entries);
    const firstName = frameNames[0];
    const firstPng = new Blob([entries[firstName] as BlobPart], { type: "image/png" });
    const files = frameNames.length === 1
      ? [{ name: firstName, blob: firstPng }]
      : [{ name: "video-frames.zip", blob }, { name: firstName, blob: firstPng }];
    return { files, preview: { kind: "image", data: URL.createObjectURL(new Blob([entries[firstName] as BlobPart], { type: "image/png" })), mime: "image/png", caption: `${bounded.length} extracted frames` }, json: { frames: bounded.length, times: bounded, width: source.width, height: source.height } };
  } finally { releaseVideo(source); }
});
export default impl;
