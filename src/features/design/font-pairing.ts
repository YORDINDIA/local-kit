import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "../images/helpers/canvas";
import { FONT_PAIRS } from "./helpers/css";
import { inspectFont } from "./helpers/font";

// Font Pairing and Font Preview (mode: preview) share this module.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  if (String(options.mode ?? "") === "preview") {
    const file = input.files?.[0];
    if (!file) throw new Error("Upload a .ttf, .otf, .woff or .woff2 font file to inspect it.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const report = inspectFont(bytes, file.name);
    const lines = [
      `File: ${file.name}`,
      `Format: ${report.format}`,
      `Family: ${report.family}`,
      `Style: ${report.style}`,
      `Glyphs: ${report.glyphs || "unavailable"}`,
      `Units per em: ${report.unitsPerEm}`,
      `Bytes: ${report.bytes}`,
      `Tables: ${report.tables.map((table) => table.tag).join(", ")}`,
      ...(report.warnings.length ? [`Warnings: ${report.warnings.join("; ")}`] : []),
    ];
    const html = `<div style="font:14px system-ui"><div style="font-family:'${escapeHtml(report.family)}',sans-serif;font-size:54px;line-height:1.1">Aa Bb Cc 0123456789</div><pre>${escapeHtml(lines.join("\n"))}</pre></div>`;
    ctx.onProgress?.(100, "Font inspected");
    return {
      text: lines.join("\n"), json: report, html,
      preview: { kind: "html", data: html, caption: report.family },
      metadata: { format: report.format, glyphs: report.glyphs, bytes: report.bytes },
    };
  }
  const selected = Number(options.index);
  const pairs = Number.isFinite(selected) && selected >= 0 && selected < FONT_PAIRS.length
    ? [FONT_PAIRS[selected]] : FONT_PAIRS;
  const text = pairs.map((pair) => `${pair.mood}\n${pair.css}\n`).join("\n");
  const html = pairs.map((pair) => `<section style="margin:0 0 24px;font:14px system-ui"><h3>${escapeHtml(pair.mood)}</h3><div style="font-family:${escapeHtml(pair.heading)};font-size:38px">Aa — Heading</div><div style="font-family:${escapeHtml(pair.body)};font-size:17px">The quick brown fox jumps over the lazy dog.</div><pre>${escapeHtml(pair.css)}</pre></section>`).join("");
  ctx.onProgress?.(100, "Pairs ready");
  return {
    text, html, json: pairs,
    preview: { kind: "html", data: html, caption: `${pairs.length} font pair${pairs.length === 1 ? "" : "s"}` },
    metadata: { pairs: pairs.length },
  };
};
export default impl;
