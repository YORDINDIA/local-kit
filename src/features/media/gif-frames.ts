import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";
import { encodeGif, canvasToFrame, decodeGifFrames } from "./helpers/gif";
import { zipSync } from "fflate";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an animated GIF.");
  const o = input.options ?? {};
  const frames = await decodeGifFrames(file, ctx);
  const format = str(o, "format", "png");
  const entries: Record<string, Uint8Array> = {};
  const blobs: Array<{ name: string; blob: Blob }> = [];
  for (let i = 0; i < frames.length; i += 1) {
    ctx.onProgress?.(((i + 1) / frames.length) * 0.8, `Frame ${i + 1}/${frames.length}`);
    const canvas = document.createElement("canvas");
    canvas.width = frames[i].width; canvas.height = frames[i].height;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("Canvas 2D is not available.");
    g.putImageData(new ImageData(new Uint8ClampedArray(frames[i].data), frames[i].width, frames[i].height), 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Frame export failed."))), "image/png"));
    const name = `frame-${String(i + 1).padStart(3, "0")}.png`;
    entries[name] = new Uint8Array(await blob.arrayBuffer());
    if (frames.length === 1) blobs.push({ name, blob });
  }
  const zip = new Blob([zipSync(entries) as BlobPart], { type: "application/zip" });
  // One frame: a PNG. Two or more frames: one ZIP of PNG files.
  const first = entries["frame-001.png"];
  return { files: frames.length === 1 ? blobs : [{ name: "gif-frames.zip", blob: zip }], preview: { kind: "image", data: URL.createObjectURL(first ? new Blob([first as BlobPart], { type: "image/png" }) : zip), mime: first ? "image/png" : "application/zip", caption: `${frames.length} GIF frames` }, json: { frames: frames.length, width: frames[0]?.width, height: frames[0]?.height, delays: frames.map((f) => f.delay) } };
});
export default impl;
