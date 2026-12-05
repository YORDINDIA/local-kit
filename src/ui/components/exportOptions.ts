// Export sources for the tool workspace. Each source is a real file from the tool,
// a file converted in this tab, or text that matches its extension. A format that
// has no real output returns null and is not offered.

import type { ToolResult, ToolSpec } from "../../core/types";
import { bytes } from "../lib/format";
import { canEncode } from "../../features/images/helpers/canvas";

export type ConvertTarget = "png" | "jpeg" | "webp";

export type ExportSource =
  | { kind: "blob"; blob: Blob; name: string }
  | { kind: "convert"; from: Blob; target: ConvertTarget; name: string };

/** An export failure. The UI translates `key` with `vars`. */
export class ExportError extends Error {
  key: string;
  vars: Record<string, string>;
  constructor(key: string, vars: Record<string, string> = {}) {
    super(key);
    this.name = "ExportError";
    this.key = key;
    this.vars = vars;
  }
}

export interface ExportOption {
  key: string;
  kind: "file" | "format";
  format: string;
  label: string;
  detail: string;
  fileIndex?: number;
  source: ExportSource;
}

/** Download extension for each declared format. */
const EXTENSIONS: Record<string, string> = {
  txt: "txt", json: "json", csv: "csv", html: "html", md: "md", svg: "svg",
  png: "png", jpeg: "jpg", webp: "webp", avif: "avif", gif: "gif", ico: "ico",
  pdf: "pdf", zip: "zip", wav: "wav", webm: "webm", mp4: "mp4", blob: "bin",
};

/** MIME type for each download extension. Each value matches the bytes that the writer produces. */
const MIME_BY_EXTENSION: Record<string, string> = {
  txt: "text/plain;charset=utf-8", md: "text/markdown;charset=utf-8", csv: "text/csv;charset=utf-8",
  json: "application/json;charset=utf-8", html: "text/html;charset=utf-8", svg: "image/svg+xml",
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", avif: "image/avif", gif: "image/gif",
  ico: "image/x-icon", pdf: "application/pdf", zip: "application/zip", wav: "audio/wav",
  webm: "video/webm", mp4: "video/mp4", bin: "application/octet-stream",
};

const CONVERT_MIME: Record<ConvertTarget, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
const GENERIC_MIME = "application/octet-stream";
const HTML_START = /^\s*(<!doctype\s+html|<html[\s>])/i;
const SVG_START = /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i;

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : "";
}

/** Groups extensions that name one format. jpg and jpeg are the same format. */
function formatKey(format: string): string {
  const extension = (EXTENSIONS[format] ?? format).toLowerCase();
  return extension === "jpg" ? "jpeg" : extension;
}

function mimeFor(extension: string, current: string): string {
  if (current && current !== GENERIC_MIME) return current;
  return MIME_BY_EXTENSION[extension] ?? GENERIC_MIME;
}

function typed(blob: Blob, mime: string): Blob {
  return blob.type === mime ? blob : new Blob([blob], { type: mime });
}

function fileSource(name: string, blob: Blob): ExportSource {
  return { kind: "blob", blob: typed(blob, mimeFor(extensionOf(name), blob.type)), name };
}

function textSource(content: string, format: string, base: string): ExportSource {
  const extension = EXTENSIONS[format] ?? format;
  return {
    kind: "blob",
    blob: new Blob([content], { type: MIME_BY_EXTENSION[extension] ?? "text/plain;charset=utf-8" }),
    name: `${base}.${extension}`,
  };
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/** Text the result carries. Pretty-printed JSON is the fallback. */
export function resultText(result: ToolResult): string | undefined {
  if (result.text) return result.text;
  if (result.json !== undefined) return JSON.stringify(result.json, null, 2);
  return undefined;
}

/** Text for the Copy button: text, then JSON, then HTML. */
export function copyableText(result: ToolResult | null): string {
  if (!result) return "";
  return resultText(result) ?? result.html ?? "";
}

function htmlOf(result: ToolResult): string | undefined {
  if (result.html) return result.html;
  const preview = result.preview;
  if (preview?.kind === "html" && typeof preview.data === "string" && preview.data) return preview.data;
  if (result.text && HTML_START.test(result.text)) return result.text;
  return undefined;
}

function dataUrlToBlob(url: string): Blob | undefined {
  const match = /^data:([^;,]+)(;base64)?,([\s\S]*)$/.exec(url);
  if (!match) return undefined;
  const [, type, encoded, payload] = match;
  if (encoded) {
    const binary = atob(payload);
    const data = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) data[index] = binary.charCodeAt(index);
    return new Blob([data], { type });
  }
  return new Blob([decodeURIComponent(payload)], { type });
}

function imageBlobOf(result: ToolResult): Blob | undefined {
  const file = result.files?.find((entry) => entry.blob.type.startsWith("image/"));
  if (file) return file.blob;
  const data = result.preview?.data;
  if (data instanceof Blob && data.type.startsWith("image/")) return data;
  if (typeof data === "string" && data.startsWith("data:image/")) return dataUrlToBlob(data);
  return undefined;
}

/** CSV text for a JSON result that holds an array of records. Headers are every key, in first-seen order. */
function recordsToCsv(result: ToolResult): string | undefined {
  if (!result.text || !isJson(result.text) || !Array.isArray(result.json)) return undefined;
  const records = (result.json as unknown[]).filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null && !Array.isArray(r));
  if (records.length === 0) return undefined;
  const headers: string[] = [];
  for (const record of records) for (const key of Object.keys(record)) if (!headers.includes(key)) headers.push(key);
  const cell = (value: unknown): string => {
    const text = value === undefined || value === null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [headers.map(cell).join(","), ...records.map((record) => headers.map((h) => cell(record[h])).join(","))];
  return `${lines.join("\n")}\n`;
}

/**
 * Resolves one format to a real output for this result.
 * Returns null when the result cannot produce the format.
 */
export function resolveFormatSource(format: string, result: ToolResult | null, base: string): ExportSource | null {
  if (!result) return null;
  const key = formatKey(format);
  const file = result.files?.find((entry) => formatKey(extensionOf(entry.name)) === key);
  if (file) return fileSource(file.name, file.blob);
  const extension = EXTENSIONS[format] ?? format;
  switch (format) {
    case "txt": {
      const text = resultText(result);
      return text ? textSource(text, format, base) : null;
    }
    case "md":
      return result.text ? textSource(result.text, format, base) : null;
    case "csv": {
      // A JSON result of records (for example mock-data-generator) exports as CSV with one header.
      const csv = recordsToCsv(result);
      if (csv) return textSource(csv, format, base);
      return result.text ? textSource(result.text, format, base) : null;
    }
    case "json":
      if (result.json !== undefined) return textSource(JSON.stringify(result.json, null, 2), format, base);
      return result.text && isJson(result.text) ? textSource(result.text, format, base) : null;
    case "svg": {
      // A tool can carry SVG in html, as qr-generator and wifi-qr do.
      const svg = [result.text, result.html].find((value) => value !== undefined && SVG_START.test(value));
      return svg ? textSource(svg, format, base) : null;
    }
    case "html": {
      const html = htmlOf(result);
      return html ? textSource(html, format, base) : null;
    }
    case "png":
    case "jpeg":
    case "webp": {
      const from = imageBlobOf(result);
      return from ? { kind: "convert", from, target: format as ConvertTarget, name: `${base}.${extension}` } : null;
    }
    default:
      return null;
  }
}

/** Encode support for the two formats that some browsers cannot write. */
export interface EncodeSupport { avif: boolean; webp: boolean; }

/** Probes avif and webp encoding once per page load. */
export async function probeEncodeSupport(): Promise<EncodeSupport> {
  const [avif, webp] = await Promise.all([canEncode("avif"), canEncode("webp")]);
  return { avif, webp };
}

export function buildExportOptions(
  spec: ToolSpec,
  result: ToolResult | null,
  support: EncodeSupport = { avif: true, webp: true },
  convertedDetail = "Converted in this tab",
): ExportOption[] {
  if (!result) return [];
  const options: ExportOption[] = [];
  (result.files ?? []).forEach((file, index) => {
    options.push({
      key: `file-${index}`,
      kind: "file",
      format: formatKey(extensionOf(file.name)) || "file",
      label: file.name,
      detail: bytes(file.blob.size),
      fileIndex: index,
      source: fileSource(file.name, file.blob),
    });
  });
  // A real file in the same format already has a file option. Skip the duplicate format option.
  const fileFormats = new Set((result.files ?? []).map((file) => formatKey(extensionOf(file.name))));
  for (const format of new Set(spec.exports ?? [])) {
    if ((format === "avif" || format === "webp") && !support[format]) continue;
    if (fileFormats.has(formatKey(format))) continue;
    const source = resolveFormatSource(format, result, spec.id);
    if (!source) continue;
    options.push({
      key: `format-${format}`,
      kind: "format",
      format,
      label: format.toUpperCase(),
      detail: source.kind === "blob" ? bytes(source.blob.size) : convertedDetail,
      source,
    });
  }
  return options;
}

/** The option that the primary Download button saves. */
export function pickPrimary(options: ExportOption[], preferred?: string): ExportOption | undefined {
  return options.find((option) => option.kind === "format" && option.format === preferred)
    ?? options.find((option) => option.kind === "file")
    ?? options[0];
}

async function convertImage(from: Blob, target: ConvertTarget): Promise<Blob> {
  const mime = CONVERT_MIME[target];
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(from);
  } catch {
    throw new ExportError("tool.export.readFailed", { format: target.toUpperCase() });
  }
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new ExportError("tool.export.noCanvas");
  }
  if (target === "jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const output = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92));
  if (!output || output.type !== mime) {
    throw new ExportError("tool.export.cannotSave", { format: target.toUpperCase() });
  }
  return output;
}

/** Produces the bytes and the download name for a source. */
export async function materialize(source: ExportSource): Promise<{ blob: Blob; name: string }> {
  if (source.kind === "blob") return { blob: source.blob, name: source.name };
  return { blob: await convertImage(source.from, source.target), name: source.name };
}

/** Starts a browser download for the blob. */
export function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
    anchor.remove();
  }, 1000);
}
