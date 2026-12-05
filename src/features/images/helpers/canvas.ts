// Shared canvas pipeline for every image tool.
// No top-level DOM access: all browser APIs are touched inside functions so the
// modules can run in a worker. Helpers have no default export and live in
// helpers/, so the generated impl manifest never registers them as tools.

import type { ToolRunContext } from "../../../core/types";

export type ImageFormat = "png" | "jpeg" | "webp" | "avif" | "gif" | "bmp" | "ico";
export type CanvasLike = OffscreenCanvas | HTMLCanvasElement;
export type Context2D = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

export const FORMAT_MIME: Record<ImageFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  bmp: "image/bmp",
  ico: "image/x-icon",
};

export const FORMAT_EXT: Record<ImageFormat, string> = {
  png: "png", jpeg: "jpg", webp: "webp", avif: "avif",
  gif: "gif", bmp: "bmp", ico: "ico",
};

export interface Capabilities {
  offscreenCanvas: boolean;
  createImageBitmap: boolean;
  domCanvas: boolean;
  /** Async probe of which formats convertToBlob/toBlob can actually encode. */
  encode: Partial<Record<ImageFormat, boolean>>;
  notes: string[];
}

let capabilityCache: Promise<Capabilities> | null = null;

export function checkCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Operation cancelled", "AbortError");
  }
}

export function report(ctx: ToolRunContext | undefined, value: number, label?: string): void {
  if (!ctx?.onProgress) return;
  const bounded = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  ctx.onProgress(bounded, label);
}

export function hasOffscreenCanvas(): boolean {
  return typeof OffscreenCanvas !== "undefined";
}

export function hasCreateImageBitmap(): boolean {
  return typeof createImageBitmap === "function";
}

/** Create a drawing surface. OffscreenCanvas is preferred; DOM canvas is a
 * main-thread fallback for browsers that lack it. */
export function makeCanvas(width: number, height: number): CanvasLike {
  const w = Math.max(1, Math.min(32767, Math.round(width || 1)));
  const h = Math.max(1, Math.min(32767, Math.round(height || 1)));
  if (hasOffscreenCanvas()) return new OffscreenCanvas(w, h);
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  throw new Error(
    "This browser has no OffscreenCanvas and no document, so images cannot be processed in this worker.",
  );
}

export function get2d(canvas: CanvasLike, willReadFrequently = true): Context2D {
  const ctx = canvas.getContext("2d", { willReadFrequently }) as Context2D | null;
  if (!ctx) throw new Error("A 2D canvas context could not be created in this browser.");
  return ctx;
}

export function canvasSize(canvas: CanvasLike): { width: number; height: number } {
  return { width: canvas.width, height: canvas.height };
}

/** Blob -> ImageBitmap with honest decode errors. */
export async function decodeImage(
  blob: Blob | undefined,
  name = "image",
  signal?: AbortSignal,
): Promise<ImageBitmap> {
  checkCancelled(signal);
  if (!blob || blob.size === 0) {
    throw new Error(`"${name}" is empty. Choose a non-empty image file.`);
  }
  if (!hasCreateImageBitmap()) {
    if (typeof document === "undefined") {
      throw new Error("createImageBitmap is unavailable in this worker. Image decoding needs a browser with createImageBitmap.");
    }
    return decodeWithImageElement(blob, name, signal);
  }
  try {
    const bitmap = await createImageBitmap(blob);
    checkCancelled(signal);
    if (!bitmap.width || !bitmap.height) throw new Error("Decoded image has zero dimensions.");
    return bitmap;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Cannot decode "${name}". The file may be corrupt or its format is unsupported by this browser. ${detail}`,
    );
  }
}

function decodeWithImageElement(blob: Blob, name: string, signal?: AbortSignal): Promise<ImageBitmap> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    const cleanup = () => URL.revokeObjectURL(url);
    const onAbort = () => {
      image.src = "";
      cleanup();
      reject(new DOMException("Operation cancelled", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    image.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      try {
        const canvas = makeCanvas(image.naturalWidth, image.naturalHeight);
        get2d(canvas).drawImage(image, 0, 0);
        cleanup();
        // No createImageBitmap: return the canvas cast as a source; callers use it only as CanvasImageSource.
        resolve(canvas as unknown as ImageBitmap);
      } catch (error) {
        cleanup();
        reject(error);
      }
    };
    image.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      reject(new Error(`Cannot decode "${name}". The file is corrupt or unsupported by this browser.`));
    };
    image.src = url;
  });
}

/** Canvas -> Blob. Honest errors when an encoding format is unsupported. */
export async function canvasToBlob(
  canvas: CanvasLike,
  format: ImageFormat,
  quality = 1,
  signal?: AbortSignal,
): Promise<Blob> {
  checkCancelled(signal);
  const mime = FORMAT_MIME[format];
  if (!mime) throw new Error(`Unknown export format "${format}".`);
  if ("convertToBlob" in canvas && typeof canvas.convertToBlob === "function") {
    try {
      const blob = await canvas.convertToBlob({ type: mime, quality: Math.min(1, Math.max(0, quality)) });
      checkCancelled(signal);
      if (!blob || blob.size === 0) throw new Error("Encoder returned an empty file.");
      return blob;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw unsupportedEncodeError(format, error);
    }
  }
  return new Promise<Blob>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      (blob) => {
        checkCancelled(signal);
        if (!blob || blob.size === 0) reject(unsupportedEncodeError(format));
        else resolve(blob);
      },
      mime,
      Math.min(1, Math.max(0, quality)),
    );
  });
}

function unsupportedEncodeError(format: ImageFormat, cause?: unknown): Error {
  const detail = cause instanceof Error ? ` ${cause.message}` : "";
  return new Error(
    `This browser cannot encode ${format.toUpperCase()}. Try PNG or JPEG, or use a browser with ${format.toUpperCase()} canvas export support.${detail}`,
  );
}

/** Probe actual encoder support once, on demand. */
export function getCapabilities(): Promise<Capabilities> {
  if (capabilityCache) return capabilityCache;
  capabilityCache = (async () => {
    const encode: Partial<Record<ImageFormat, boolean>> = {};
    const notes: string[] = [];
    const offscreen = hasOffscreenCanvas();
    const bitmap = hasCreateImageBitmap();
    const dom = typeof document !== "undefined";
    if (!offscreen && !dom) notes.push("No OffscreenCanvas and no DOM canvas: image tools are unavailable in this worker.");
    if (!bitmap) notes.push("createImageBitmap is unavailable: image decoding falls back to <img> on the main thread.");
    let probe: CanvasLike | null = null;
    try {
      probe = makeCanvas(2, 2);
      const ctx = get2d(probe);
      ctx.fillStyle = "#224466";
      ctx.fillRect(0, 0, 2, 2);
    } catch (error) {
      notes.push(error instanceof Error ? error.message : String(error));
    }
    if (probe) {
      for (const format of ["png", "jpeg", "webp", "avif", "gif", "bmp"] as ImageFormat[]) {
        try {
          const blob = await canvasToBlob(probe, format, 0.8);
          // Strict match only. A browser that cannot encode returns PNG, which must count as a failure.
          encode[format] = blob.type === FORMAT_MIME[format];
        } catch {
          encode[format] = false;
        }
      }
    }
    for (const format of ["webp", "avif", "gif", "bmp"] as ImageFormat[]) {
      if (encode[format] === false) notes.push(`${format.toUpperCase()} export is not supported here; pick PNG or JPEG.`);
    }
    return { offscreenCanvas: offscreen, createImageBitmap: bitmap, domCanvas: dom, encode, notes };
  })();
  return capabilityCache;
}

const strictEncodeCache = new Map<ImageFormat, Promise<boolean>>();

/** True only when this browser returns a blob whose type equals the requested MIME type.
 * A browser that cannot encode returns PNG, which counts as false. Cached per format. */
export function canEncode(format: ImageFormat): Promise<boolean> {
  const cached = strictEncodeCache.get(format);
  if (cached) return cached;
  const probe = (async () => {
    try {
      const canvas = makeCanvas(2, 2);
      const ctx = get2d(canvas);
      ctx.fillStyle = "#224466";
      ctx.fillRect(0, 0, 2, 2);
      const blob = await canvasToBlob(canvas, format, 0.8);
      return blob.type === FORMAT_MIME[format];
    } catch {
      return false;
    }
  })();
  strictEncodeCache.set(format, probe);
  return probe;
}

function formatLabel(format: ImageFormat): string {
  return format === "webp" ? "WebP" : format === "avif" ? "AVIF" : format.toUpperCase();
}

/** Throws before any bytes are produced when this browser cannot write the format.
 * Writers never fall back to other bytes under the requested file name. */
export async function assertCanEncode(format: ImageFormat): Promise<void> {
  if (!(await canEncode(format))) {
    throw new Error(`This browser cannot save ${formatLabel(format)} images. Choose PNG or JPEG.`);
  }
}

/** Assert that a given export format can be encoded here, with a clear message. */
export async function requireEncodeFormat(format: ImageFormat): Promise<void> {
  if (format === "ico") return; // ICO is a container built by buildIco (ico.ts), not a canvas writer.
  await assertCanEncode(format);
}

/** Read pixels, run a synchronous transform, write pixels back. */
export async function pixelPass(
  canvas: CanvasLike,
  transform: (data: Uint8ClampedArray, width: number, height: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  checkCancelled(signal);
  const ctx = get2d(canvas);
  const width = canvas.width;
  const height = canvas.height;
  const image = ctx.getImageData(0, 0, width, height);
  checkCancelled(signal);
  transform(image.data, width, height);
  checkCancelled(signal);
  ctx.putImageData(image, 0, 0);
}

/** Draw a source onto a new canvas with optional target size. */
export function drawToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  smoothing: ImageSmoothingQuality = "high",
): CanvasLike {
  const canvas = makeCanvas(width, height);
  const ctx = get2d(canvas);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = smoothing;
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

/** createImageBitmap with a resize hint when available; otherwise draw manually. */
export async function decodeResized(
  blob: Blob,
  name: string,
  width: number,
  height: number,
  signal?: AbortSignal,
): Promise<CanvasImageSource> {
  const bitmap = await decodeImage(blob, name, signal);
  const source = bitmap as CanvasImageSource;
  if (bitmap.width === width && bitmap.height === height) return source;
  const canvas = drawToCanvas(source, width, height);
  if ("close" in bitmap && typeof bitmap.close === "function") bitmap.close();
  return canvas;
}

export interface ImageInfo {
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  megapixels: number;
  aspect: string;
}

export async function inspectImage(blob: Blob, name: string, signal?: AbortSignal): Promise<ImageInfo> {
  const bitmap = await decodeImage(blob, name, signal);
  const info: ImageInfo = {
    name,
    size: blob.size,
    type: blob.type || "unknown",
    width: bitmap.width,
    height: bitmap.height,
    megapixels: Math.round(((bitmap.width * bitmap.height) / 1_000_000) * 1000) / 1000,
    aspect: simplifyRatio(bitmap.width, bitmap.height),
  };
  if (typeof bitmap.close === "function") bitmap.close();
  return info;
}

export function simplifyRatio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(Math.round(width), Math.round(height)) || 1;
  return `${Math.round(width) / divisor}:${Math.round(height) / divisor}`;
}

export function parseNumber(value: unknown, fallback: number, min = 0, max = 100000): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function parseFormat(value: unknown, fallback: ImageFormat): ImageFormat {
  const raw = String(value ?? "").toLowerCase().replace(/^image\//, "").replace("jpg", "jpeg");
  return (["png", "jpeg", "webp", "avif", "gif", "bmp", "ico"] as ImageFormat[]).includes(raw as ImageFormat)
    ? (raw as ImageFormat)
    : fallback;
}

export function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

export function clampUnit(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function resultFile(name: string, blob: Blob): { name: string; blob: Blob } {
  return { name, blob };
}

export function imagePreview(blob: Blob, caption?: string) {
  return {
    kind: "image" as const,
    data: blob,
    mime: blob.type || "image/png",
    caption,
  };
}

export function isCorruptError(error: unknown): boolean {
  return error instanceof Error && /decode|corrupt|unsupported|empty|dimension/i.test(error.message);
}

/** Blob -> data URL without DOM APIs, so previews also work in a worker. */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunk = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return `data:${blob.type || "application/octet-stream"};base64,${btoa(binary)}`;
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
