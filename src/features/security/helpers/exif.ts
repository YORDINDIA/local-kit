// EXIF inspection and metadata stripping. JPEG/PNG metadata is removed by
// rewriting containers without re-encoding pixels; other formats re-encode.

import type { ToolRunContext } from "../../../core/types";

export async function readExif(bytes: Uint8Array): Promise<Record<string, unknown>> {
  const exifr = (await import("exifr")).default;
  let parsed: Record<string, unknown> | undefined;
  try {
    parsed = await exifr.parse(bytes, {
      tiff: true, exif: true, gps: true, translateValues: true,
    });
  } catch {
    throw new Error("This image could not be opened.");
  }
  if (!parsed) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (value === null || value === undefined) continue;
    if (typeof value === "object" && !(value instanceof Date)) continue;
    out[key] = value instanceof Date ? value.toISOString() : value;
  }
  return out;
}

export interface StripResult { blob: Blob; method: string; removed: number }

export async function stripMetadata(file: File, bytes: Uint8Array, ctx?: ToolRunContext): Promise<StripResult> {
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const type = file.type || "";
  if (type === "image/jpeg" || type === "image/jpg") return stripJpeg(bytes);
  if (type === "image/png") return stripPng(bytes);
  return reencode(file, bytes, ctx);
}

function stripJpeg(bytes: Uint8Array): StripResult {
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) throw new Error("This image could not be opened.");
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;
  let removed = 0;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    let marker = bytes[pos + 1];
    while (marker === 0xff) { pos += 1; marker = bytes[pos + 1]; }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.subarray(pos, pos + 2)); pos += 2; continue;
    }
    if (marker === 0xda) { parts.push(bytes.subarray(pos)); break; }
    if (marker === 0xd9) { parts.push(bytes.subarray(pos)); break; }
    const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
    const segment = bytes.subarray(pos, pos + 2 + len);
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (drop) removed += 1; else parts.push(segment);
    pos += 2 + len;
  }
  if (removed === 0) return { blob: new Blob([bytes as BlobPart], { type: "image/jpeg" }), method: "no metadata found", removed: 0 };
  return { blob: new Blob(parts as BlobPart[], { type: "image/jpeg" }), method: "JPEG segment rewrite (pixels unchanged)", removed };
}

function stripPng(bytes: Uint8Array): StripResult {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((b, i) => bytes[i] === b)) throw new Error("This image could not be opened.");
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  let removed = 0;
  while (pos + 12 <= bytes.length) {
    const len = ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
    const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    const chunk = bytes.subarray(pos, pos + 12 + len);
    if (["eXIf", "tEXt", "iTXt", "zTXt", "tIME"].includes(type)) removed += 1;
    else parts.push(chunk);
    pos += 12 + len;
    if (type === "IEND") break;
  }
  if (removed === 0) return { blob: new Blob([bytes as BlobPart], { type: "image/png" }), method: "no metadata found", removed: 0 };
  return { blob: new Blob(parts as BlobPart[], { type: "image/png" }), method: "PNG chunk rewrite (pixels unchanged)", removed };
}

async function reencode(file: File, bytes: Uint8Array, ctx?: ToolRunContext): Promise<StripResult> {
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: file.type || "image/png" }));
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas is not available in this browser.");
  c.drawImage(bitmap as CanvasImageSource, 0, 0);
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return { blob, method: "Re-encoded to PNG (pixels visually unchanged, metadata removed)", removed: -1 };
}
