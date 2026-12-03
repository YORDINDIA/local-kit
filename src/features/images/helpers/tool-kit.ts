// ToolImplementation factories shared by image tools. Each tool file supplies
// only its real work function; decoding, progress, cancellation, encoding and
// previews are handled here. No default export.

import type { ToolImplementation, ToolResult, ToolRunContext, ToolRunInput } from "../../../core/types";
import {
  canvasToBlob, checkCancelled, decodeImage, FORMAT_EXT, get2d, imagePreview, makeCanvas,
  parseFormat, parseNumber, report, requireEncodeFormat, type CanvasLike, type ImageFormat,
} from "./canvas";

export interface LoadedImage {
  file: File;
  canvas: CanvasLike;
  name: string;
}

export function getFiles(input: ToolRunInput, min = 1, max = 500): File[] {
  const files = (input.files ?? []).filter((file) => Boolean(file) && typeof file.size === "number");
  if (files.length < min) throw new Error(`Add at least ${min} image${min === 1 ? "" : "s"} to run this tool.`);
  if (files.length > max) throw new Error(`This tool accepts at most ${max} files. You supplied ${files.length}.`);
  return files;
}

export async function loadImages(
  files: File[],
  signal?: AbortSignal,
  ctx?: ToolRunContext,
  maxPixels = 120_000_000,
): Promise<LoadedImage[]> {
  const loaded: LoadedImage[] = [];
  for (let index = 0; index < files.length; index++) {
    checkCancelled(signal);
    const file = files[index];
    const bitmap = await decodeImage(file, file.name || `image ${index + 1}`, signal);
    if (bitmap.width * bitmap.height > maxPixels) {
      if (typeof bitmap.close === "function") bitmap.close();
      throw new Error(`"${file.name}" is too large (${bitmap.width}×${bitmap.height}). Resize it below ${Math.round(maxPixels / 1e6)} megapixels first.`);
    }
    const canvas = makeCanvas(bitmap.width, bitmap.height);
    get2d(canvas).drawImage(bitmap, 0, 0);
    if (typeof bitmap.close === "function") bitmap.close();
    loaded.push({ file, canvas, name: file.name || `image-${index + 1}` });
    report(ctx, ((index + 1) / files.length) * 20, `Loaded ${index + 1}/${files.length}`);
  }
  return loaded;
}

export function baseName(name: string): string {
  return String(name || "image").replace(/\.[^.]+$/, "").replace(/[^\w.\- ()]+/g, "_").slice(0, 120) || "image";
}

export async function encodeCanvas(
  canvas: CanvasLike,
  name: string,
  format: ImageFormat,
  quality = 1,
  signal?: AbortSignal,
): Promise<{ name: string; blob: Blob }> {
  await requireEncodeFormat(format);
  const blob = await canvasToBlob(canvas, format, quality, signal);
  return { name: `${baseName(name)}.${FORMAT_EXT[format]}`, blob };
}

export function exportOptions(options: Record<string, unknown>, fallback: ImageFormat = "png"): { format: ImageFormat; quality: number } {
  return {
    format: parseFormat(options.format ?? options.exportFormat ?? options.to, fallback),
    quality: parseNumber(options.quality ?? 0.92, 0.92, 0.01, 1),
  };
}

export interface SingleImageJob {
  name: string;
  work: (
    canvas: CanvasLike,
    options: Record<string, unknown>,
    input: ToolRunInput,
    ctx: ToolRunContext,
    signal: AbortSignal,
  ) => Promise<ToolResult | void> | ToolResult | void;
  defaultFormat?: ImageFormat;
  suffix?: string;
  metadata?: (canvas: CanvasLike, options: Record<string, unknown>) => Record<string, string | number | boolean>;
}

/** One input image, one output image. Work may return a custom ToolResult. */
export function singleImage(job: SingleImageJob): ToolImplementation {
  return async (input, ctx) => {
    const { signal } = ctx;
    const files = getFiles(input, 1, 1);
    const [loaded] = await loadImages(files, signal, ctx);
    report(ctx, 15, "Image loaded");
    const custom = await job.work(loaded.canvas, input.options ?? {}, input, ctx, signal);
    checkCancelled(signal);
    if (custom && (custom.files?.length || custom.text || custom.html || custom.json || custom.preview)) return custom;
    const { format, quality } = exportOptions(input.options ?? {}, job.defaultFormat ?? "png");
    const file = await encodeCanvas(loaded.canvas, `${baseName(loaded.name)}${job.suffix ?? "-edited"}`, format, quality, signal);
    report(ctx, 100, "Done");
    return {
      files: [file],
      preview: imagePreview(file.blob, file.name),
      metadata: { source: loaded.name, width: loaded.canvas.width, height: loaded.canvas.height, format, ...job.metadata?.(loaded.canvas, input.options ?? {}) },
    };
  };
}

export interface MultiImageJob {
  name: string;
  min?: number;
  max?: number;
  work: (
    images: LoadedImage[],
    options: Record<string, unknown>,
    input: ToolRunInput,
    ctx: ToolRunContext,
    signal: AbortSignal,
  ) => Promise<ToolResult>;
}

export function multiImage(job: MultiImageJob): ToolImplementation {
  return async (input, ctx) => {
    const files = getFiles(input, job.min ?? 2, job.max ?? 500);
    const images = await loadImages(files, ctx.signal, ctx);
    const result = await job.work(images, input.options ?? {}, input, ctx, ctx.signal);
    checkCancelled(ctx.signal);
    report(ctx, 100, "Done");
    return result;
  };
}

export function textResult(text: string, caption?: string): ToolResult {
  return { text, preview: { kind: "text", data: text, caption } };
}
