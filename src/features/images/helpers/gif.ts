// GIF encoding (gifenc) and frame extraction (gifuct-js). No default export.

import { GIFEncoder, quantize, applyPalette } from "gifenc";
import { parseGIF, decompressFrames } from "gifuct-js";
import type { ToolRunContext } from "../../../core/types";
import { checkCancelled, get2d, makeCanvas, report, type CanvasLike } from "./canvas";

export interface GifFrame {
  canvas: CanvasLike;
  delay: number;
  index: number;
}

export interface EncodeGifOptions {
  delay?: number;
  colors?: number;
  repeat?: number;
  loop?: boolean;
  optimize?: boolean;
}

export async function encodeGif(
  frames: CanvasLike[],
  options: EncodeGifOptions = {},
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<Blob> {
  checkCancelled(signal);
  if (!frames.length) throw new Error("Add at least one frame to make a GIF.");
  if (frames.length > 600) throw new Error("GIF maker accepts at most 600 frames.");
  const delay = Math.max(20, Math.min(10000, Math.round(options.delay ?? 200)));
  const colors = Math.max(2, Math.min(256, Math.round(options.colors ?? 128)));
  const gif = GIFEncoder();
  let previous: Uint8ClampedArray | null = null;
  for (let index = 0; index < frames.length; index++) {
    checkCancelled(signal);
    const canvas = frames[index];
    const image = get2d(canvas, true).getImageData(0, 0, canvas.width, canvas.height);
    let pixels = image.data;
    if (options.optimize && previous && previous.length === pixels.length) {
      pixels = new Uint8ClampedArray(pixels);
      let changed = false;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] !== previous[i] || pixels[i + 1] !== previous[i + 1] || pixels[i + 2] !== previous[i + 2]) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        // Identical frames still need a delay slot; write a minimal palette frame.
        const palette = quantize(pixels, colors);
        const indexed = applyPalette(pixels, palette);
        gif.writeFrame(indexed, canvas.width, canvas.height, { palette, delay, repeat: options.loop === false ? -1 : 0 });
        report(ctx, ((index + 1) / frames.length) * 100, `Frame ${index + 1}/${frames.length}`);
        continue;
      }
    }
    const palette = quantize(pixels, colors);
    const indexed = applyPalette(pixels, palette);
    gif.writeFrame(indexed, canvas.width, canvas.height, { palette, delay, repeat: options.loop === false ? -1 : 0 });
    if (options.optimize) previous = new Uint8ClampedArray(pixels);
    report(ctx, ((index + 1) / frames.length) * 100, `Frame ${index + 1}/${frames.length}`);
  }
  gif.finish();
  checkCancelled(signal);
  const bytes = gif.bytes();
  return new Blob([bytes as BlobPart], { type: "image/gif" });
}

/** Decode an animated GIF into full-size RGBA canvases with per-frame delays. */
export async function decodeGif(blob: Blob, name = "animation.gif", signal?: AbortSignal, ctx?: ToolRunContext): Promise<GifFrame[]> {
  checkCancelled(signal);
  if (!blob || blob.size === 0) throw new Error(`"${name}" is empty.`);
  let parsed;
  try {
    parsed = parseGIF(await blob.arrayBuffer());
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot read "${name}" as a GIF. The file is corrupt or not a GIF. ${detail}`);
  }
  checkCancelled(signal);
  if (parsed.header.signature !== "GIF") throw new Error(`"${name}" is not a GIF file.`);
  let frames;
  try {
    frames = decompressFrames(parsed, true);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot decode frames of "${name}". The GIF is corrupt. ${detail}`);
  }
  if (!frames.length) throw new Error(`"${name}" has no frames.`);
  const width = parsed.lsd.width, height = parsed.lsd.height;
  const result: GifFrame[] = [];
  let base = get2d(makeCanvas(width, height), true).getImageData(0, 0, width, height);
  for (let index = 0; index < frames.length; index++) {
    checkCancelled(signal);
    const frame = frames[index];
    const dims = frame.dims;
    let current = new ImageData(new Uint8ClampedArray(base.data), width, height);
    const patch = frame.patch;
    const transparent = frame.transparentIndex;
    const hasTransparency = transparent >= 0;
    for (let py = 0; py < dims.height; py++) {
      const targetY = dims.top + py;
      if (targetY < 0 || targetY >= height) continue;
      for (let px = 0; px < dims.width; px++) {
        const targetX = dims.left + px;
        if (targetX < 0 || targetX >= width) continue;
        const sourceIndex = (py * dims.width + px) * 4;
        if (hasTransparency && patch[sourceIndex + 3] === 0) continue;
        const targetIndex = (targetY * width + targetX) * 4;
        current.data[targetIndex] = patch[sourceIndex];
        current.data[targetIndex + 1] = patch[sourceIndex + 1];
        current.data[targetIndex + 2] = patch[sourceIndex + 2];
        current.data[targetIndex + 3] = 255;
      }
    }
    const canvas = makeCanvas(width, height);
    get2d(canvas).putImageData(current, 0, 0);
    result.push({ canvas, delay: Math.max(20, frame.delay || 100), index });
    // GIF disposal: 2 restores background, 3 restores previous frame.
    if (frame.disposalType === 2) {
      base = get2d(makeCanvas(width, height), true).getImageData(0, 0, width, height);
    } else if (frame.disposalType !== 3) {
      base = current;
    }
    report(ctx, ((index + 1) / frames.length) * 100, `Frame ${index + 1}/${frames.length}`);
  }
  return result;
}
