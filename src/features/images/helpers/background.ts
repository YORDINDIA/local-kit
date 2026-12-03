// Background removal helpers: solid/white background, signature extraction and
// green-screen keying. All pixel work; no top-level DOM. No default export.

import type { ToolRunContext } from "../../../core/types";
import { checkCancelled, clampByte, get2d, pixelPass, report, type CanvasLike } from "./canvas";
import { parseColor } from "./color";

export interface ColorKeyOptions {
  color?: string;
  tolerance?: number;
  feather?: number;
  contiguous?: boolean;
  spillSuppression?: boolean;
  invert?: boolean;
}

function distance(r: number, g: number, b: number, target: { r: number; g: number; b: number }): number {
  return Math.hypot(r - target.r, g - target.g, b - target.b);
}

function floodFillMask(data: Uint8ClampedArray, width: number, height: number, threshold: number, target: { r: number; g: number; b: number }, signal?: AbortSignal): Uint8Array {
  const mask = new Uint8Array(width * height);
  const stack: number[] = [];
  const pushIfMatch = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const index = y * width + x;
    if (mask[index]) return;
    const p = index * 4;
    if (distance(data[p], data[p + 1], data[p + 2], target) <= threshold) {
      mask[index] = 1;
      stack.push(index);
    }
  };
  for (let x = 0; x < width; x++) { pushIfMatch(x, 0); pushIfMatch(x, height - 1); }
  for (let y = 0; y < height; y++) { pushIfMatch(0, y); pushIfMatch(width - 1, y); }
  let visited = 0;
  while (stack.length) {
    if ((visited++ & 4095) === 0) checkCancelled(signal);
    const index = stack.pop()!;
    const x = index % width, y = Math.floor(index / width);
    pushIfMatch(x + 1, y);
    pushIfMatch(x - 1, y);
    pushIfMatch(x, y + 1);
    pushIfMatch(x, y - 1);
  }
  return mask;
}

/** Make one colour transparent. Feather softens edges; contiguous limits the
 * key to the background connected to the image border. */
export async function colorKey(
  canvas: CanvasLike,
  options: ColorKeyOptions = {},
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<{ changed: number; total: number }> {
  const target = parseColor(options.color ?? "#ffffff");
  const tolerance = Math.max(0, Math.min(441.67, Number(options.tolerance ?? 32) || 0));
  const feather = Math.max(0, Math.min(200, Number(options.feather ?? 12) || 0));
  const width = canvas.width, height = canvas.height;
  const source = get2d(canvas, true).getImageData(0, 0, width, height);
  checkCancelled(signal);
  const mask = options.contiguous ? floodFillMask(source.data, width, height, tolerance, target, signal) : null;
  let changed = 0;
  const data = source.data;
  for (let index = 0; index < width * height; index++) {
    if ((index & 4095) === 0) checkCancelled(signal);
    if (mask && !mask[index]) continue;
    const p = index * 4;
    const dist = distance(data[p], data[p + 1], data[p + 2], target);
    let alphaFactor: number;
    if (dist <= tolerance) alphaFactor = 0;
    else if (dist >= tolerance + feather) alphaFactor = 1;
    else alphaFactor = (dist - tolerance) / feather;
    if (options.invert) alphaFactor = 1 - alphaFactor;
    if (alphaFactor < 1) {
      if (options.spillSuppression && target.g > target.r && target.g > target.b) {
        data[p + 1] = Math.min(data[p + 1], Math.max(data[p], data[p + 2]) + 12);
      }
      const oldAlpha = data[p + 3] / 255;
      data[p + 3] = clampByte(255 * oldAlpha * alphaFactor);
      changed++;
    }
  }
  checkCancelled(signal);
  get2d(canvas).putImageData(source, 0, 0);
  report(ctx, 100, "Background removed");
  return { changed, total: width * height };
}

/** Lift a dark signature from a light sheet and crop to its ink bounds. */
export async function extractSignature(
  canvas: CanvasLike,
  threshold = 170,
  tolerance = 45,
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<{ found: boolean; bounds?: { x: number; y: number; width: number; height: number } }> {
  const width = canvas.width, height = canvas.height;
  const data = get2d(canvas, true).getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    if ((y & 63) === 0) checkCancelled(signal);
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const lum = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
      if (lum < threshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { found: false };
  const pad = Math.max(2, Math.round(Math.min(width, height) * 0.01));
  const bounds = {
    x: Math.max(0, minX - pad), y: Math.max(0, minY - pad),
    width: Math.min(width, maxX + pad + 1) - Math.max(0, minX - pad),
    height: Math.min(height, maxY + pad + 1) - Math.max(0, minY - pad),
  };
  // Reject nearly full-page "ink" (a dark photo is not a signature).
  if (bounds.width > width * 0.98 || bounds.height > height * 0.98) return { found: false };
  await colorKey(canvas, { color: "#ffffff", tolerance, feather: 20, contiguous: false }, signal, ctx);
  return { found: true, bounds };
}

/** Chroma-key green or blue with spill suppression. */
export async function greenScreen(
  canvas: CanvasLike,
  preset: "green" | "blue" | "custom" = "green",
  customColor?: string,
  tolerance = 60,
  feather = 30,
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<void> {
  const color = preset === "green" ? "#00ff00" : preset === "blue" ? "#0000ff" : customColor ?? "#00ff00";
  await colorKey(canvas, { color, tolerance, feather, contiguous: false, spillSuppression: true }, signal, ctx);
}
