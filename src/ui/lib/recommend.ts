import type { DragEvent } from "react";
import type { ToolSpec } from "../../core/types";
import { registry } from "./bridge";
import type { Handoff } from "./context";

const IMAGE = /\.(png|jpe?g|webp|avif|gif|bmp|svg|heic)$/i;
const PDF = /\.pdf$/i;
const SHEET = /\.(csv|tsv|xlsx?|ods)$/i;
const JSON = /\.(json|jsonl|ndjson|ya?ml)$/i;
const ARCHIVE = /\.(zip|tar|gz|7z|rar)$/i;
const CODE = /\.(js|jsx|ts|tsx|py|css|html|xml|sh|md|txt|log)$/i;

export interface DetectedKind { label: string; count: number; format: string }

export function detectFiles(files: File[]): DetectedKind[] {
  const buckets = new Map<string, DetectedKind>();
  for (const file of files) {
    const name = file.name || "file";
    let label = "File";
    if (file.type.startsWith("image/") || IMAGE.test(name)) label = "Image";
    else if (PDF.test(name) || file.type === "application/pdf") label = "PDF";
    else if (SHEET.test(name)) label = "Spreadsheet";
    else if (JSON.test(name)) label = "Structured data";
    else if (ARCHIVE.test(name)) label = "Archive";
    else if (CODE.test(name) || file.type.startsWith("text/")) label = "Text";
    const format = name.includes(".") ? name.split(".").pop()!.toUpperCase() : "FILE";
    const key = `${label}:${format}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.count += 1;
    else buckets.set(key, { label, count: 1, format });
  }
  return [...buckets.values()].sort((a, b) => b.count - a.count).slice(0, 6);
}

const RULES: Array<{ test: (label: string) => boolean; ids: string[] }> = [
  { test: (label) => label === "Image", ids: ["image-compress", "image-resize", "image-convert", "photo-editor"] },
  { test: (label) => label === "PDF", ids: ["pdf-merge", "pdf-compress", "pdf-split", "pdf-viewer"] },
  { test: (label) => label === "Spreadsheet", ids: ["csv-studio", "csv-cleaner", "csv-to-json", "csv-chart"] },
  { test: (label) => label === "Structured data", ids: ["json-studio", "json-formatter", "yaml-json", "json-validator"] },
  { test: (label) => label === "Archive", ids: ["zip-tool", "zip-create", "file-inspector"] },
  { test: (label) => label === "Text", ids: ["text-cleaner", "word-counter", "markdown-editor", "find-replace"] },
  { test: (label) => label === "File", ids: ["file-inspector", "file-type-detector", "file-hash"] },
];

export function recommendTools(handoff: Handoff | null): ToolSpec[] {
  const api = registry();
  const resolve = (id: string) => api.findTool(id) ?? api.TOOLS.find((tool) => tool.id === id);
  if (!handoff) return [resolve("json-studio"), resolve("image-compress"), resolve("word-counter")].filter(Boolean) as ToolSpec[];
  const candidates: ToolSpec[] = [];
  if (handoff.text && !handoff.files?.length) {
    for (const id of ["text-cleaner", "word-counter", "json-studio", "markdown-editor"]) {
      const tool = resolve(id);
      if (tool) candidates.push(tool);
    }
  }
  for (const kind of detectFiles(handoff.files ?? [])) {
    const rule = RULES.find((entry) => entry.test(kind.label));
    for (const id of rule?.ids ?? []) {
      const tool = resolve(id);
      if (tool && !candidates.includes(tool)) candidates.push(tool);
    }
  }
  return candidates.slice(0, 4);
}

/** Read dropped files, including files inside dropped folders when the browser exposes entries. */
export async function collectDroppedFiles(event: DragEvent): Promise<File[]> {
  const items = Array.from(event.dataTransfer?.items ?? []);
  const entries = items.map((item) => {
    const withEntry = item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null };
    return typeof withEntry.webkitGetAsEntry === "function" ? withEntry.webkitGetAsEntry() : null;
  }).filter(Boolean) as FileSystemEntry[];
  if (!entries.length) return Array.from(event.dataTransfer?.files ?? []);

  const results: File[] = [];
  const readEntry = (entry: FileSystemEntry): Promise<void> => new Promise((resolve) => {
    if (entry.isFile) {
      (entry as FileSystemFileEntry).file((file) => { results.push(file); resolve(); }, () => resolve());
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const all: FileSystemEntry[] = [];
      const next = () => reader.readEntries(async (batch) => {
        if (!batch.length) {
          await Promise.all(all.slice(0, 200).map(readEntry));
          resolve();
          return;
        }
        all.push(...batch);
        next();
      }, () => resolve());
      next();
    } else resolve();
  });
  await Promise.all(entries.map(readEntry));
  return results;
}
