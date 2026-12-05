// Shared PDF primitives. No DOM access at module load time.
// All functions validate inputs, honour cancellation and throw specific errors.

import { PDFDocument, PDFName, PDFDict, PDFRawStream, decodePDFRawStream } from "@cantoo/pdf-lib";
import type { ToolRunContext, ToolRunInput } from "../../../core/types";

export class PdfProtectedError extends Error {
  constructor(message = "This PDF is password-protected.") {
    super(message);
    this.name = "PdfProtectedError";
  }
}

export class PdfInvalidError extends Error {
  constructor(message = "This PDF could not be processed.") {
    super(message);
    this.name = "PdfInvalidError";
  }
}

export class PdfUnsupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfUnsupportedError";
  }
}

export function assertAlive(ctx: ToolRunContext): void {
  if (ctx.signal.aborted) {
    const err = new DOMException("Operation cancelled", "AbortError");
    throw err;
  }
}

export function report(ctx: ToolRunContext, value: number, label?: string): void {
  ctx.onProgress?.(Math.max(0, Math.min(100, value)), label);
}

export function requireFiles(input: ToolRunInput, min = 1): File[] {
  const files = (input.files ?? []).filter((f) => f instanceof File);
  if (files.length < min) throw new PdfInvalidError("Choose at least one PDF file.");
  return files;
}

export async function readBytes(file: File, ctx?: ToolRunContext): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  if (ctx) assertAlive(ctx);
  return new Uint8Array(buffer);
}

export function looksLikePdf(bytes: Uint8Array): boolean {
  const head = String.fromCharCode(...bytes.subarray(0, 5));
  return head === "%PDF-";
}

export async function loadPdf(
  bytes: Uint8Array,
  opts: { allowEncrypted?: boolean } = {},
): Promise<PDFDocument> {
  if (!looksLikePdf(bytes)) throw new PdfInvalidError();
  try {
    const doc = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
      capNumbers: false,
    });
    if (doc.isEncrypted && !opts.allowEncrypted) throw new PdfProtectedError();
    return doc;
  } catch (err) {
    if (err instanceof PdfProtectedError || err instanceof PdfInvalidError) throw err;
    throw new PdfInvalidError();
  }
}

export async function savePdf(doc: PDFDocument, name: string, ctx?: ToolRunContext): Promise<{ name: string; blob: Blob }> {
  if (ctx) assertAlive(ctx);
  const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  if (ctx) assertAlive(ctx);
  return { name, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) };
}

export function pdfResult(
  files: Array<{ name: string; blob: Blob }>,
  metadata: Record<string, string | number | boolean> = {},
  notice?: string,
) {
  return { files, preview: { kind: "pdf" as const, mime: "application/pdf" }, metadata, ...(notice ? { notice } : {}) };
}

/** Parse a page selection string. Supports: all, odd, even, 1-3,5,8-, 1,3-4. */
export function parsePageRanges(spec: unknown, total: number): number[] {
  if (spec === undefined || spec === null || spec === "" || spec === "all") {
    return Array.from({ length: total }, (_, i) => i);
  }
  if (spec === "odd") return Array.from({ length: total }, (_, i) => (i % 2 === 0 ? i : -1)).filter((i) => i >= 0);
  if (spec === "even") return Array.from({ length: total }, (_, i) => (i % 2 === 1 ? i : -1)).filter((i) => i >= 0);
  const raw = Array.isArray(spec) ? spec.map(String).join(",") : String(spec);
  const out = new Set<number>();
  for (const part of raw.split(/[,\s]+/).filter(Boolean)) {
    const m = /^(\d+)?\s*-\s*(\d+)?$/.exec(part);
    if (m) {
      const start = m[1] ? Number(m[1]) : 1;
      const end = m[2] ? Number(m[2]) : total;
      for (let p = Math.max(1, start); p <= Math.min(total, end); p++) out.add(p - 1);
    } else if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p >= 1 && p <= total) out.add(p - 1);
    } else {
      throw new PdfInvalidError(`Invalid page range: ${part}`);
    }
  }
  return [...out].sort((a, b) => a - b);
}

export function parseOptions(input: ToolRunInput): Record<string, unknown> {
  return (input.options ?? {}) as Record<string, unknown>;
}

export function stringOpt(o: Record<string, unknown>, key: string, fallback = ""): string {
  const v = o[key];
  return v === undefined || v === null ? fallback : String(v);
}

export function numberOpt(o: Record<string, unknown>, key: string, fallback: number): number {
  const v = o[key];
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function boolOpt(o: Record<string, unknown>, key: string, fallback = false): boolean {
  const v = o[key];
  if (v === undefined || v === null) return fallback;
  return v === true || v === "true" || v === 1 || v === "1";
}

export function safeName(name: string, suffix: string, ext = "pdf"): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[^\w .-]/g, "_");
  return `${base}-${suffix}.${ext}`;
}

export interface EmbeddedImage {
  name: string;
  blob: Blob;
  width: number;
  height: number;
  filter: string;
}

/**
 * Extract embedded raster images using @cantoo/pdf-lib's low-level XObject access.
 * DCTDecode (JPEG) and JPXDecode are returned verbatim. FlateDecode raw
 * pixel data is converted to PNG via an OffscreenCanvas when available.
 */
export async function extractEmbeddedImages(
  doc: PDFDocument,
  ctx: ToolRunContext,
): Promise<EmbeddedImage[]> {
  const results: EmbeddedImage[] = [];
  let imageIndex = 0;
  const pages = doc.getPages();
  for (let pi = 0; pi < pages.length; pi++) {
    assertAlive(ctx);
    report(ctx, (pi / pages.length) * 80, `Page ${pi + 1}`);
    const resources = pages[pi].node.Resources();
    let xObjects: PDFDict | undefined;
    try {
      const raw = resources instanceof PDFDict ? resources.lookup(PDFName.of("XObject")) : undefined;
      xObjects = raw instanceof PDFDict ? raw : undefined;
    } catch { xObjects = undefined; }
    if (!xObjects) continue;
    const seen = new Set<string>();
    for (const [key] of xObjects.entries()) {
      assertAlive(ctx);
      let stream: unknown;
      try {
        stream = xObjects.lookup(key);
      } catch {
        continue;
      }
      if (!(stream instanceof PDFRawStream)) continue;
      const raw = stream as PDFRawStream;
      const subtype = raw.dict.lookup(PDFName.of("Subtype"));
      if (!subtype || subtype.toString() !== "/Image") continue;
      const filterObj = raw.dict.lookup(PDFName.of("Filter"));
      const filter = filterObj ? filterObj.toString() : "";
      const width = Number(raw.dict.lookup(PDFName.of("Width"))?.toString() ?? 0);
      const height = Number(raw.dict.lookup(PDFName.of("Height"))?.toString() ?? 0);
      const fingerprint = `${width}x${height}:${filter}:${raw.contents.length}`;
      if (seen.has(fingerprint)) continue;
      seen.add(fingerprint);
      imageIndex += 1;
      const name = `image-${String(imageIndex).padStart(3, "0")}`;
      if (filter.includes("DCT")) {
        results.push({ name: `${name}.jpg`, blob: new Blob([raw.contents as BlobPart], { type: "image/jpeg" }), width, height, filter });
      } else if (filter.includes("JPX")) {
        results.push({ name: `${name}.jp2`, blob: new Blob([raw.contents as BlobPart], { type: "image/jp2" }), width, height, filter });
      } else {
        try {
          const decoded = decodePDFRawStream(raw).decode();
          const bpc = Number(raw.dict.lookup(PDFName.of("BitsPerComponent"))?.toString() ?? 8);
          const csObj = raw.dict.lookup(PDFName.of("ColorSpace"));
          const cs = csObj ? csObj.toString() : "/DeviceRGB";
          const png = await rawPixelsToPng(decoded, width, height, bpc, cs, ctx);
          if (png) results.push({ name: `${name}.png`, blob: png, width, height, filter: filter || "FlateDecode" });
        } catch {
          // Unsupported colour space or inline image: skip, do not fabricate.
        }
      }
    }
  }
  report(ctx, 100, "Done");
  return results;
}

async function rawPixelsToPng(
  bytes: Uint8Array,
  width: number,
  height: number,
  bpc: number,
  colorSpace: string,
  ctx: ToolRunContext,
): Promise<Blob | null> {
  if (bpc !== 8 || !width || !height) return null;
  let channels = 3;
  if (colorSpace.includes("DeviceGray") || colorSpace.includes("Indexed")) channels = 1;
  if (colorSpace.includes("DeviceCMYK")) channels = 4;
  const need = width * height * channels;
  if (bytes.length < need) return null;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    assertAlive(ctx);
    const s = i * channels;
    const d = i * 4;
    if (channels === 1) {
      const g = bytes[s];
      rgba[d] = g; rgba[d + 1] = g; rgba[d + 2] = g; rgba[d + 3] = 255;
    } else if (channels === 4) {
      const c = bytes[s] / 255, m = bytes[s + 1] / 255, y = bytes[s + 2] / 255, k = bytes[s + 3] / 255;
      rgba[d] = 255 * (1 - c) * (1 - k);
      rgba[d + 1] = 255 * (1 - m) * (1 - k);
      rgba[d + 2] = 255 * (1 - y) * (1 - k);
      rgba[d + 3] = 255;
    } else {
      rgba[d] = bytes[s]; rgba[d + 1] = bytes[s + 1]; rgba[d + 2] = bytes[s + 2]; rgba[d + 3] = 255;
    }
  }
  const canvas = makeCanvas(width, height);
  if (!canvas) return null;
  canvas.getContext("2d")!.putImageData(new ImageData(rgba, width, height), 0, 0);
  return await canvasToBlob(canvas, "image/png");
}

export function makeCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  if (typeof document !== "undefined") {
    const el = document.createElement("canvas");
    el.width = width; el.height = height;
    return el;
  }
  return null;
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  type: string,
  quality?: number,
): Promise<Blob> {
  if ("convertToBlob" in canvas) {
    return await canvas.convertToBlob({ type, quality });
  }
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed."))), type, quality);
  });
}

export function humanBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Bundle named blobs into a ZIP using fflate. */
export async function zipBlobs(
  files: Array<{ name: string; blob: Blob }>,
  ctx?: ToolRunContext,
): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const record: Record<string, Uint8Array> = {};
  for (const file of files) {
    if (ctx) assertAlive(ctx);
    record[file.name] = new Uint8Array(await file.blob.arrayBuffer());
  }
  return new Blob([zipSync(record, { level: 6 }) as BlobPart], { type: "application/zip" });
}

export const PDF_MIME = "application/pdf";
