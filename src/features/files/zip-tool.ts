// Canonical ZIP impl: create, browse and extract, selected by `tab`.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { humanBytes } from "./helpers/inspect";
import { entryBlob, isZip, makeZip, readZip } from "./helpers/zip";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const tab = String(opts.tab ?? "extract");
  const files = input.files ?? [];

  if (tab === "create") {
    if (!files.length) throw new Error("Add files to the archive.");
    const level = ({ store: 0, fast: 1, balanced: 6, smallest: 9 } as Record<string, 0 | 1 | 6 | 9>)[String(opts.compression ?? "balanced")] ?? 6;
    const name = String(opts.archiveName || "archive.zip").replace(/\.zip$/i, "") + ".zip";
    const entries = await Promise.all(files.map(async (f) => ({ name: f.webkitRelativePath || f.name, buffer: new Uint8Array(await f.arrayBuffer()) })));
    const blob = await makeZip(entries, level, ctx);
    return {
      files: [{ name, blob }],
      metadata: { entries: entries.length, bytes: blob.size, compression: String(opts.compression ?? "balanced") },
      notice: "Folder paths are preserved when the folder is dropped with its relative paths.",
    };
  }

  if (!files.length) throw new Error("Choose a ZIP file.");
  const archive = files[0];
  const bytes = new Uint8Array(await archive.arrayBuffer());
  if (!isZip(bytes)) throw new Error("This archive could not be opened.");
  const entries = await readZip(bytes, ctx);
  const rows = entries.map((e) => ({ name: e.name, bytes: e.data.length, readable: humanBytes(e.data.length) }));
  const table = `| Entry | Size |\n| --- | --- |\n${rows.map((r) => `| ${r.name} | ${r.readable} |`).join("\n")}`;

  if (tab === "browse") {
    return {
      text: table,
      json: rows,
      metadata: { entries: entries.length, bytes: bytes.length },
      preview: { kind: "text", data: table, caption: "Archive contents" },
    };
  }

  const selected = opts.selected;
  const chosen = Array.isArray(selected) && selected.length
    ? entries.filter((e) => (selected as unknown[]).includes(e.name))
    : entries;
  if (!chosen.length) throw new Error("No files were selected for extraction.");
  if (chosen.length === 1) {
    const entry = chosen[0];
    return { files: [{ name: entry.name.split("/").pop() || entry.name, blob: entryBlob(entry) }], text: table, metadata: { entries: chosen.length } };
  }
  const out: Record<string, Uint8Array> = {};
  for (const e of chosen) out[e.name] = e.data;
  const { zipSync } = await import("fflate");
  const blob = new Blob([zipSync(out, { level: 0 }) as BlobPart], { type: "application/zip" });
  return {
    text: table,
    files: [{ name: "extracted.zip", blob }],
    metadata: { entries: chosen.length, bytes: blob.size },
  };
};
export default impl;
