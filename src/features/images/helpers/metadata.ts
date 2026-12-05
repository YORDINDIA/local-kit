// EXIF reading with exifr and lossless metadata removal for JPEG/PNG.
// Other formats are honestly reported as needing a re-encode. No default export.

import exifr from "exifr";

export interface MetadataResult {
  fields: Array<{ key: string; value: string }>;
  raw: Record<string, unknown>;
}

function displayValue(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(displayValue).join(", ");
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined)
      .map(([key, v]) => `${key}: ${displayValue(v)}`);
    return entries.length ? entries.join("; ") : "";
  }
  return String(value ?? "");
}

export async function readMetadata(blob: Blob): Promise<MetadataResult> {
  let raw: Record<string, unknown> = {};
  try {
    raw = (await exifr.parse(blob, {
      tiff: true, exif: true, gps: true, iptc: true, xmp: true,
    } as Parameters<typeof exifr.parse>[1])) ?? {};
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read metadata. The image may be corrupt or have no EXIF block. ${detail}`);
  }
  const fields: Array<{ key: string; value: string }> = [];
  for (const [key, value] of Object.entries(raw)) {
    const printed = displayValue(value);
    if (printed && printed !== "[object Object]") fields.push({ key, value: printed });
  }
  fields.sort((a, b) => a.key.localeCompare(b.key));
  return { fields, raw };
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  let text = "";
  for (let i = start; i < end && i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
  return text;
}

/** Remove APP1/APP13/COM metadata segments from a JPEG without re-encoding. */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const parts: Uint8Array[] = [bytes.slice(0, 2)];
  let offset = 2;
  let removed = 0;
  let copiedTail = false;
  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      parts.push(bytes.slice(offset));
      copiedTail = true;
      break;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xd9 || marker === 0xda) {
      parts.push(bytes.slice(offset));
      copiedTail = true;
      break;
    }
    if (offset + 4 > bytes.length) {
      parts.push(bytes.slice(offset));
      copiedTail = true;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (length < 2 || offset + 2 + length > bytes.length) return null;
    const identifier = ascii(bytes, offset + 4, Math.min(offset + 24, offset + 2 + length));
    const isMetadata = marker === 0xfe
      || (marker >= 0xe0 && marker <= 0xef && /^(Exif\0\0|http:\/\/ns\.adobe\.com\/xap\/1\.0\/\0|Photoshop 3\.0\0|ICC_PROFILE\0)/.test(identifier));
    if (isMetadata) removed++;
    else parts.push(bytes.slice(offset, offset + 2 + length));
    offset += 2 + length;
  }
  if (!copiedTail && offset < bytes.length) parts.push(bytes.slice(offset));
  // Nothing to remove: return the original bytes unchanged. The caller reports that pixels are unchanged.
  if (!removed) return bytes;
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(size);
  let cursor = 0;
  for (const part of parts) { output.set(part, cursor); cursor += part.length; }
  return output;
}

const PNG_METADATA_CHUNKS = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);

/** Remove text/EXIF/time chunks from a PNG without touching pixel data. */
export function stripPngMetadata(bytes: Uint8Array): Uint8Array | null {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 8 || signature.some((byte, index) => bytes[index] !== byte)) return null;
  const parts: Uint8Array[] = [bytes.slice(0, 8)];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let removed = 0;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const type = ascii(bytes, offset + 4, offset + 8);
    const total = 12 + length;
    if (offset + total > bytes.length) return null;
    if (PNG_METADATA_CHUNKS.has(type)) removed++;
    else parts.push(bytes.slice(offset, offset + total));
    offset += total;
    if (type === "IEND") break;
  }
  // Nothing to remove: return the original bytes unchanged. The caller reports that pixels are unchanged.
  if (!removed) return bytes;
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(size);
  let cursor = 0;
  for (const part of parts) { output.set(part, cursor); cursor += part.length; }
  return output;
}

export interface StripResult { blob: Blob; method: string }

/** Lossless strip where possible; a clear error for formats that need re-encode. */
export async function stripMetadata(blob: Blob, name: string): Promise<StripResult> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const lower = name.toLowerCase();
  const stripped = lower.endsWith(".jpg") || lower.endsWith(".jpeg") || blob.type === "image/jpeg"
    ? stripJpegMetadata(bytes)
    : lower.endsWith(".png") || blob.type === "image/png"
      ? stripPngMetadata(bytes)
      : null;
  if (stripped) {
    const changed = stripped.length !== bytes.length;
    return {
      blob: new Blob([stripped as BlobPart], { type: blob.type || "image/jpeg" }),
      method: changed ? "lossless chunk removal" : "no metadata found, file unchanged",
    };
  }
  throw new Error(
    `"${name}" is not JPEG or PNG, so metadata cannot be stripped without re-encoding. Use Image Converter first, then Remove Metadata.`,
  );
}
