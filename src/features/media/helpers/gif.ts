// GIF encoding via gifenc. No DOM access at module load.
import { GIFEncoder, quantize, applyPalette } from "gifenc";
import { parseGIF, decompressFrames } from "gifuct-js";
import type { ToolRunContext } from "../../../core/types";
import { check, progress } from "../../utilities/helpers/core";

export interface GifFrame {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  delay: number;
}

export interface GifOptions {
  colors?: number;
  repeat?: number;
  ctx?: ToolRunContext;
}

export async function encodeGif(frames: GifFrame[], o: GifOptions = {}): Promise<Blob> {
  if (frames.length === 0) throw new Error("Add at least one frame.");
  const colors = Math.max(2, Math.min(256, o.colors ?? 128));
  const gif = GIFEncoder();
  let globalPalette: number[][] | undefined;
  for (let index = 0; index < frames.length; index += 1) {
    check(o.ctx?.signal);
    const frame = frames[index];
    const palette = quantize(frame.data, colors);
    const indexed = applyPalette(frame.data, palette);
    gif.writeFrame(indexed, frame.width, frame.height, {
      palette: globalPalette ?? palette,
      delay: Math.max(10, frame.delay),
      repeat: o.repeat ?? 0,
    });
    if (!globalPalette) globalPalette = palette;
    progress(o.ctx ?? { signal: new AbortController().signal }, (index + 1) / frames.length, "Encoding GIF frames");
    if (index % 4 === 0) await Promise.resolve();
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}

export function canvasToFrame(canvas: HTMLCanvasElement, delay: number): GifFrame {
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas 2D is not available.");
  const image = g.getImageData(0, 0, canvas.width, canvas.height);
  return { data: image.data, width: canvas.width, height: canvas.height, delay };
}

/** Decode every frame of an animated GIF with gifuct-js. */
export async function decodeGifFrames(file: File, ctx?: ToolRunContext): Promise<GifFrame[]> {
  const binary = await file.arrayBuffer();
  check(ctx?.signal);
  let parsed: ReturnType<typeof parseGIF>;
  try {
    parsed = parseGIF(binary);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not parse the GIF. ${detail}`);
  }
  const decoded = decompressFrames(parsed, true);
  if (!decoded.length) throw new Error("The GIF contains no frames.");
  const canvas = document.createElement("canvas");
  canvas.width = parsed.lsd.width;
  canvas.height = parsed.lsd.height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas 2D is not available.");
  const frames: GifFrame[] = [];
  for (let index = 0; index < decoded.length; index += 1) {
    check(ctx?.signal);
    const frame = decoded[index];
    const patch = frame.patch;
    const dims = frame.dims;
    if (frame.disposalType === 2) {
      g.clearRect(dims.left, dims.top, dims.width, dims.height);
    }
    const temporary = document.createElement("canvas");
    temporary.width = dims.width;
    temporary.height = dims.height;
    const tg = temporary.getContext("2d");
    if (!tg) throw new Error("Canvas 2D is not available.");
    const patchData = new ImageData(new Uint8ClampedArray(patch), dims.width, dims.height);
    tg.putImageData(patchData, 0, 0);
    g.drawImage(temporary, dims.left, dims.top);
    const image = g.getImageData(0, 0, canvas.width, canvas.height);
    frames.push({ data: image.data, width: canvas.width, height: canvas.height, delay: Math.max(10, frame.delay || 100) });
    if (ctx) progress(ctx, (index + 1) / decoded.length, "Decoding GIF frames");
    if (index % 8 === 0) await Promise.resolve();
  }
  return frames;
}
