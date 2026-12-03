// Canonical impl for file inspection, hex viewing, type detection, size
// analysis, duplicate detection, comparison and folder overview.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { digest } from "./helpers/crypto";
import {
  base64Preview, detectSignature, extToMime, fileSummary, hexDump, humanBytes, mimeToExts,
} from "./helpers/inspect";

function mode(input: Parameters<ToolImplementation>[0]): string {
  const opts = (input.options ?? {}) as Record<string, unknown>;
  return String(opts.mode ?? "inspect");
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = input.files ?? [];
  if (!files.length) throw new Error("Drop a file to inspect.");
  const m = mode(input);
  const opts = (input.options ?? {}) as Record<string, unknown>;

  if (m === "hex-viewer") {
    const file = files[0];
    const bytes = new Uint8Array(await file.arrayBuffer());
    const offset = Math.max(0, Number(opts.offset) || 0);
    const length = Math.max(16, Math.min(1024 * 1024, Number(opts.length) || 4096));
    return {
      text: hexDump(bytes, offset, length, ctx),
      json: { size: bytes.length, offset, length, sha256: await digest(bytes) },
      metadata: { bytes: bytes.length, offset, length },
    };
  }

  if (m === "file-type-detector") {
    const rows = [];
    for (let i = 0; i < files.length; i++) {
      if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
      const buffer = await files[i].arrayBuffer();
      const bytes = new Uint8Array(buffer.slice(0, 4096) as ArrayBuffer);
      const sig = detectSignature(bytes);
      const ext = files[i].name.split(".").pop()?.toLowerCase() ?? "";
      rows.push({
        name: files[i].name,
        detected: sig?.mime ?? "unknown",
        label: sig?.label ?? "Unknown signature",
        extension: ext,
        extensionMime: extToMime(ext) ?? "unknown",
        magic: [...bytes.subarray(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join(" "),
      });
    }
    return {
      text: rows.map((r) => `${r.name}: ${r.label} (${r.detected})`).join("\n"),
      json: rows,
      metadata: { files: rows.length },
    };
  }

  if (m === "file-size-analyzer") {
    const rows = files.map((f) => ({ name: f.name, bytes: f.size, readable: humanBytes(f.size), type: f.type || "unknown" }));
    rows.sort((a, b) => b.bytes - a.bytes);
    return {
      text: `| File | Size | Type |\n| --- | --- | --- |\n${rows.map((r) => `| ${r.name} | ${r.readable} | ${r.type} |`).join("\n")}`,
      json: { files: rows, total: files.reduce((a, f) => a + f.size, 0) },
      metadata: { files: rows.length, totalBytes: files.reduce((a, f) => a + f.size, 0) },
    };
  }

  if (m === "duplicate-files") {
    const seen = new Map<string, string[]>();
    for (let i = 0; i < files.length; i++) {
      if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
      const bytes = new Uint8Array(await files[i].arrayBuffer());
      const hash = await digest(bytes);
      const group = seen.get(hash) ?? [];
      group.push(files[i].name);
      seen.set(hash, group);
      ctx.onProgress?.(((i + 1) / files.length) * 100, files[i].name);
    }
    const groups = [...seen.entries()].filter(([, names]) => names.length > 1).map(([hash, names]) => ({ sha256: hash, names }));
    return {
      text: groups.length ? groups.map((g) => `${g.sha256}: ${g.names.join(", ")}`).join("\n") : "No duplicate files found.",
      json: { groups, hashed: files.length },
      metadata: { duplicates: groups.length, hashed: files.length },
    };
  }

  if (m === "file-compare") {
    if (files.length < 2) throw new Error("Choose two files to compare.");
    const [a, b] = await Promise.all([new Uint8Array(await files[0].arrayBuffer()), new Uint8Array(await files[1].arrayBuffer())]);
    if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    let firstDiff = -1;
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      if (a[i] !== b[i]) { firstDiff = i; break; }
    }
    const identical = a.length === b.length && firstDiff === -1;
    return {
      text: identical
        ? `Identical: both files are ${a.length} bytes.`
        : `Different. First differing byte at offset ${firstDiff === -1 ? `size mismatch (${a.length} vs ${b.length})` : firstDiff}.`,
      json: { identical, sizeA: a.length, sizeB: b.length, firstDiff, sha256A: await digest(a), sha256B: await digest(b) },
      metadata: { identical: identical ? "yes" : "no", sizeA: a.length, sizeB: b.length },
    };
  }

  if (m === "folder-inspector") {
    const summary = fileSummary(files, ctx);
    const rows = Object.entries(summary.byExt).sort((a, b) => b[1].bytes - a[1].bytes);
    return {
      text: `| Extension | Files | Bytes | Readable |\n| --- | --- | --- | --- |\n${rows.map(([ext, s]) => `| ${ext || "none"} | ${s.count} | ${s.bytes} | ${humanBytes(s.bytes)} |`).join("\n")}`,
      json: summary,
      metadata: { files: summary.count, totalBytes: summary.total },
    };
  }

  // Default: full file inspector.
  const file = files[0];
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const sig = detectSignature(bytes);
  const [sha256, sha512] = await Promise.all([digest(bytes), digest(bytes, "SHA-512")]);
  return {
    text: `| Field | Value |\n| --- | --- |\n| Name | ${file.name} |\n| Size | ${humanBytes(file.size)} |\n| Declared type | ${file.type || "unknown"} |\n| Detected type | ${sig?.mime ?? "unknown"} |\n| Signature | ${sig?.label ?? "unknown"} |\n| SHA-256 | ${sha256} |\n| SHA-512 | ${sha512} |\n| Extension MIME | ${extToMime(file.name.split(".").pop() ?? "") ?? "unknown"} |`,
    json: {
      name: file.name,
      size: file.size,
      declaredType: file.type,
      detected: sig,
      sha256,
      sha512,
      base64: file.size <= 256 * 1024 ? base64Preview(bytes.subarray(0, 4096)) : undefined,
    },
    preview: { kind: "text", data: hexDump(bytes, 0, 512, ctx), caption: "First 512 bytes" },
    metadata: { bytes: file.size, detected: sig?.mime ?? "unknown" },
  };
};
export default impl;
