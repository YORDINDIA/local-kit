// ZIP helpers built on fflate. All processing is local.

import type { ToolRunContext } from "../../../core/types";

export interface ZipEntry { name: string; data: Uint8Array }

export async function toEntries(
  files: Array<{ name: string; buffer: Uint8Array }>,
  ctx?: ToolRunContext,
): Promise<Record<string, Uint8Array>> {
  const out: Record<string, Uint8Array> = {};
  for (const file of files) {
    if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    out[file.name] = file.buffer;
    ctx?.onProgress?.((Object.keys(out).length / files.length) * 50, file.name);
  }
  return out;
}

export async function makeZip(
  files: Array<{ name: string; buffer: Uint8Array }>,
  level: 0 | 1 | 3 | 6 | 9 = 6,
  ctx?: ToolRunContext,
): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const record = await toEntries(files, ctx);
  const bytes = zipSync(record, { level });
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  ctx?.onProgress?.(100, "ZIP ready");
  return new Blob([bytes as BlobPart], { type: "application/zip" });
}

export interface UnzippedFile { name: string; data: Uint8Array }

export async function readZip(bytes: Uint8Array, ctx?: ToolRunContext): Promise<UnzippedFile[]> {
  const { unzipSync } = await import("fflate");
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    throw new Error("This archive could not be opened.");
  }
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  return Object.entries(entries)
    .filter(([name]) => !name.endsWith("/"))
    .map(([name, data]) => ({ name, data }));
}

export function isZip(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07);
}

export function entryBlob(entry: UnzippedFile): Blob {
  return new Blob([entry.data as BlobPart], { type: guessMime(entry.name) });
}

export function guessMime(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    txt: "text/plain", json: "application/json", csv: "text/csv", html: "text/html",
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif",
    webp: "image/webp", svg: "image/svg+xml", pdf: "application/pdf",
    xml: "application/xml", md: "text/markdown", js: "text/javascript",
    css: "text/css", zip: "application/zip", mp3: "audio/mpeg", mp4: "video/mp4",
  };
  return map[ext] ?? "application/octet-stream";
}
