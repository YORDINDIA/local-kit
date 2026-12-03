// File inspection primitives: signatures, hex output, folder summaries.

import type { ToolRunContext } from "../../../core/types";
import { hex } from "./crypto";

export interface Signature { mime: string; label: string; confidence: "high" | "medium" }

const SIGNATURES: Array<{ bytes: number[]; mime: string; label: string; offset?: number }> = [
  { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], mime: "image/png", label: "PNG image" },
  { bytes: [0xff, 0xd8, 0xff], mime: "image/jpeg", label: "JPEG image" },
  { bytes: [0x47, 0x49, 0x46, 0x38], mime: "image/gif", label: "GIF image" },
  { bytes: [0x42, 0x4d], mime: "image/bmp", label: "BMP image" },
  { bytes: [0x52, 0x49, 0x46, 0x46], mime: "image/webp", label: "RIFF container (often WebP/WAV/AVI)" },
  { bytes: [0x25, 0x50, 0x44, 0x46, 0x2d], mime: "application/pdf", label: "PDF document" },
  { bytes: [0x50, 0x4b, 0x03, 0x04], mime: "application/zip", label: "ZIP archive" },
  { bytes: [0x1f, 0x8b], mime: "application/gzip", label: "GZIP stream" },
  { bytes: [0x7f, 0x45, 0x4c, 0x46], mime: "application/x-elf", label: "ELF executable" },
  { bytes: [0x4d, 0x5a], mime: "application/x-dosexec", label: "Windows executable" },
  { bytes: [0xcf, 0x12, 0x20, 0x8b], mime: "application/x-ole-storage", label: "OLE compound (DOC/XLS/PPT)" },
  { bytes: [0x00, 0x00, 0x01, 0x00], mime: "image/x-icon", label: "ICO image" },
  { bytes: [0x66, 0x74, 0x79, 0x70], mime: "video/mp4", label: "ISO BMFF media", offset: 4 },
  { bytes: [0x4f, 0x67, 0x67, 0x53], mime: "audio/ogg", label: "Ogg stream" },
  { bytes: [0x49, 0x44, 0x33], mime: "audio/mpeg", label: "MP3 with ID3" },
  { bytes: [0xfd, 0xff], mime: "audio/mpeg", label: "MP3 frame" },
  { bytes: [0x7b, 0x22], mime: "application/json", label: "JSON object" },
  { bytes: [0x3c, 0x3f, 0x78, 0x6d, 0x6c], mime: "application/xml", label: "XML declaration" },
  { bytes: [0x3c, 0x21, 0x44, 0x4f, 0x43, 0x54, 0x59, 0x50, 0x45], mime: "text/html", label: "HTML doctype" },
];

export function detectSignature(bytes: Uint8Array): Signature | null {
  for (const sig of SIGNATURES) {
    const offset = sig.offset ?? 0;
    if (bytes.length < offset + sig.bytes.length) continue;
    if (sig.bytes.every((b, i) => bytes[offset + i] === b)) {
      return { mime: sig.mime, label: sig.label, confidence: "high" };
    }
  }
  if (bytes.length >= 16) {
    const sample = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, 256));
    if (/^[\x09\x0a\x0d\x20-\x7e]+$/.test(sample.trim())) return { mime: "text/plain", label: "Plain text", confidence: "medium" };
  }
  return null;
}

export function extToMime(ext: string): string | null {
  const map: Record<string, string> = {
    txt: "text/plain", md: "text/markdown", csv: "text/csv", json: "application/json",
    xml: "application/xml", html: "text/html", htm: "text/html", css: "text/css",
    js: "text/javascript", ts: "text/typescript", png: "image/png", jpg: "image/jpeg",
    jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
    pdf: "application/pdf", zip: "application/zip", gz: "application/gzip",
    mp3: "audio/mpeg", wav: "audio/wav", mp4: "video/mp4", webm: "video/webm",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return map[ext.toLowerCase().replace(/^\./, "")] ?? null;
}

export function mimeToExts(mime: string): string[] {
  const out: string[] = [];
  for (const [ext, m] of Object.entries({
    txt: "text/plain", md: "text/markdown", csv: "text/csv", json: "application/json",
    png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp",
    svg: "image/svg+xml", pdf: "application/pdf", zip: "application/zip",
    mp3: "audio/mpeg", wav: "audio/wav", mp4: "video/mp4", webm: "video/webm",
  })) if (m === mime.toLowerCase()) out.push(ext);
  return out;
}

export function hexDump(bytes: Uint8Array, offset = 0, length = 4096, ctx?: ToolRunContext): string {
  const end = Math.min(bytes.length, offset + length);
  const lines: string[] = [];
  for (let i = offset; i < end; i += 16) {
    if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    const chunk = bytes.subarray(i, Math.min(i + 16, end));
    const bytesText = [...chunk].map((b) => b.toString(16).padStart(2, "0")).join(" ").padEnd(47, " ");
    const ascii = [...chunk].map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${i.toString(16).padStart(8, "0")}  ${bytesText}  |${ascii}|`);
    ctx?.onProgress?.(((i - offset) / (end - offset)) * 100, "Hex view");
  }
  return lines.join("\n");
}

export function humanBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  return `${i === 0 ? v : v.toFixed(1)} ${units[i]}`;
}

export function fileSummary(files: File[], ctx?: ToolRunContext) {
  const byExt: Record<string, { count: number; bytes: number }> = {};
  let total = 0;
  for (const f of files) {
    if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    const ext = (f.name.split(".").pop() ?? "no extension").toLowerCase();
    const entry = byExt[ext] ?? { count: 0, bytes: 0 };
    entry.count += 1;
    entry.bytes += f.size;
    byExt[ext] = entry;
    total += f.size;
    ctx?.onProgress?.((total / files.reduce((a, b) => a + b.size, 0) || 1) * 100, f.name);
  }
  return { byExt, total, count: files.length };
}

export function base64Preview(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}

export { hex };
