// Batch helpers: progress-aware iteration and ZIP packaging via fflate.
// No default export.

import { zip } from "fflate";
import type { ToolRunContext } from "../../../core/types";
import { checkCancelled, report } from "./canvas";

export async function forEachFile<T>(
  files: File[],
  worker: (file: File, index: number) => Promise<T>,
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<T[]> {
  checkCancelled(signal);
  if (!files.length) throw new Error("Add at least one file to process.");
  const results: T[] = [];
  for (let index = 0; index < files.length; index++) {
    checkCancelled(signal);
    results.push(await worker(files[index], index));
    report(ctx, ((index + 1) / files.length) * 100, `${index + 1} of ${files.length}`);
  }
  return results;
}

function safeName(name: string): string {
  const cleaned = String(name || "file").replace(/\\/g, "/").split("/").pop() || "file";
  return cleaned.replace(/[^\w.\- ()]+/g, "_").slice(0, 180) || "file";
}

export async function buildZip(
  files: Array<{ name: string; blob: Blob }>,
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<Blob> {
  checkCancelled(signal);
  if (!files.length) throw new Error("There are no files to package into a ZIP.");
  const used = new Set<string>();
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    checkCancelled(signal);
    let name = safeName(file.name);
    while (used.has(name)) {
      const dot = name.lastIndexOf(".");
      name = dot > 0 ? `${name.slice(0, dot)}-${used.size + 1}${name.slice(dot)}` : `${name}-${used.size + 1}`;
    }
    used.add(name);
    entries[name] = new Uint8Array(await file.blob.arrayBuffer());
  }
  checkCancelled(signal);
  const zipped = await new Promise<Uint8Array>((resolve, reject) => {
    zip(entries, { level: 6 }, (error, data) => {
      if (error) reject(error);
      else resolve(data);
    });
  });
  checkCancelled(signal);
  report(ctx, 100, "ZIP ready");
  return new Blob([zipped as BlobPart], { type: "application/zip" });
}
