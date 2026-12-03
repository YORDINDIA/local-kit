// ICO container builder, app icon and favicon drawing. No default export.

import { canvasToBlob, get2d, makeCanvas, type CanvasLike } from "./canvas";
import { cssColor } from "./color";

export interface IconOptions {
  background?: string;
  radius?: number;
  padding?: number;
  foreground?: string;
  fontSize?: number;
  fontFamily?: string;
  bold?: boolean;
}

export function iconCanvas(source: CanvasImageSource, size: number, options: IconOptions = {}): CanvasLike {
  const s = Math.max(1, Math.min(1024, Math.round(size)));
  const canvas = makeCanvas(s, s);
  const ctx = get2d(canvas);
  const bg = options.background ?? "#161922";
  ctx.fillStyle = cssColor(bg);
  ctx.fillRect(0, 0, s, s);
  const radius = Math.min(s / 2, Math.max(0, options.radius ?? s * 0.22));
  if (radius > 0) {
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(s - radius, 0);
    ctx.quadraticCurveTo(s, 0, s, radius);
    ctx.lineTo(s, s - radius);
    ctx.quadraticCurveTo(s, s, s - radius, s);
    ctx.lineTo(radius, s);
    ctx.quadraticCurveTo(0, s, 0, s - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = cssColor(bg);
    ctx.fillRect(0, 0, s, s);
  }
  const padding = Math.max(0, Math.min(s * 0.35, options.padding ?? s * 0.14));
  const inner = s - padding * 2;
  ctx.drawImage(source, padding, padding, inner, inner);
  return canvas;
}

export function textIconCanvas(text: string, size: number, options: IconOptions = {}): CanvasLike {
  const label = String(text ?? "").trim().slice(0, 3);
  if (!label) throw new Error("Enter a letter, initials or emoji for the favicon.");
  const s = Math.max(16, Math.min(1024, Math.round(size)));
  const canvas = makeCanvas(s, s);
  const ctx = get2d(canvas);
  const bg = cssColor(options.background ?? "#151922");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);
  const radius = Math.min(s / 2, Math.max(0, options.radius ?? s * 0.22));
  if (radius > 0) {
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(s - radius, 0);
    ctx.quadraticCurveTo(s, 0, s, radius);
    ctx.lineTo(s, s - radius);
    ctx.quadraticCurveTo(s, s, s - radius, s);
    ctx.lineTo(radius, s);
    ctx.quadraticCurveTo(0, s, 0, s - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);
  }
  const fontSize = Math.min(s * 0.72, Math.max(8, options.fontSize ?? s * 0.6));
  ctx.font = `${options.bold === false ? "500" : "800"} ${fontSize}px ${options.fontFamily ?? "system-ui, sans-serif"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = cssColor(options.foreground ?? "#ffffff");
  ctx.fillText(label, s / 2, s / 2 + fontSize * 0.04, s * 0.9);
  return canvas;
}

export interface IcoEntry { size: number; blob: Blob }

/** Build a valid multi-size ICO from PNG blobs (PNG-in-ICO, supported by all
 * modern browsers and Windows). */
export async function buildIco(entries: IcoEntry[]): Promise<Blob> {
  if (!entries.length) throw new Error("Generate at least one icon size.");
  const images = await Promise.all(entries.map(async (entry) => ({
    size: Math.max(1, Math.min(256, Math.round(entry.size))),
    bytes: new Uint8Array(await entry.blob.arrayBuffer()),
  })));
  const headerSize = 6 + images.length * 16;
  const total = images.reduce((sum, image) => sum + image.bytes.length, headerSize);
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = headerSize;
  images.forEach((image, index) => {
    const entry = 6 + index * 16;
    bytes[entry] = image.size === 256 ? 0 : image.size;
    bytes[entry + 1] = image.size === 256 ? 0 : image.size;
    bytes[entry + 2] = 0;
    bytes[entry + 3] = 0;
    view.setUint16(entry + 4, 1, true);
    view.setUint16(entry + 6, 32, true);
    view.setUint32(entry + 8, image.bytes.length, true);
    view.setUint32(entry + 12, offset, true);
    bytes.set(image.bytes, offset);
    offset += image.bytes.length;
  });
  return new Blob([buffer], { type: "image/x-icon" });
}

export async function icoFromCanvas(canvas: CanvasLike, sizes: number[]): Promise<Blob> {
  const unique = [...new Set(sizes.map((size) => Math.max(1, Math.min(256, Math.round(size)))))].sort((a, b) => a - b);
  const entries: IcoEntry[] = [];
  for (const size of unique) {
    const scaled = size === canvas.width ? canvas : makeCanvas(size, size);
    if (scaled !== canvas) get2d(scaled).drawImage(canvas, 0, 0, size, size);
    entries.push({ size, blob: await canvasToBlob(scaled, "png") });
  }
  return buildIco(entries);
}

export const FAVICON_SIZES = [16, 32, 48];
export const APP_ICON_IOS_SIZES = [20, 29, 40, 60, 76, 83.5, 1024];
export const APP_ICON_ANDROID_SIZES = [48, 72, 96, 144, 192, 512];
