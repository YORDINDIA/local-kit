import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, escapeHtml, parseNumber, requireEncodeFormat, parseFormat } from "./helpers/canvas";
import { rasterizeSvg, sanitizeSvg } from "./helpers/svg";
import { inspectSvg, optimizeSvg } from "../design/helpers/css";
import { cropCanvas } from "./helpers/geometry";

// SVG Viewer, SVG to PNG, SVG Optimizer and SVG Inspector share this module.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const mode = String(options.mode ?? "preview");
  const file = input.files?.[0];
  const source = (input.text ?? (file ? await file.text() : "")).trim();
  if (!source) throw new Error("Paste SVG markup or upload an .svg file.");
  const check = sanitizeSvg(source);
  if (!check.report.valid) throw new Error(check.report.error ?? "Invalid SVG.");

  if (mode === "rasterize") {
    if (String(options.format ?? "").toLowerCase() === "svg") throw new Error("SVG to PNG cannot output SVG. Choose PNG, JPEG or WebP.");
    const format = parseFormat(options.format, "png");
    await requireEncodeFormat(format);
    const width = Math.max(1, Math.min(16384, Math.round(parseNumber(options.width, check.report.width || 512, 1, 16384))));
    const height = Math.max(1, Math.min(16384, Math.round(parseNumber(options.height, check.report.height || width, 1, 16384))));
    const canvas = await rasterizeSvg(source, width, height, ctx.signal);
    const blob = await canvasToBlob(canvas, format, parseNumber(options.quality, 1, 0.01, 1), ctx.signal);
    return {
      files: [{ name: `image.${format === "jpeg" ? "jpg" : format}`, blob }],
      preview: { kind: "image", data: blob, mime: blob.type, caption: `${width}×${height}` },
      metadata: { width, height, format, removed: check.report.removed.join(", ") },
      notice: check.report.removed.length ? `Removed unsafe content before rasterising: ${check.report.removed.join(", ")}.` : undefined,
    };
  }
  if (mode === "optimize") {
    const result = optimizeSvg(source);
    return {
      text: result.svg,
      files: [{ name: "optimized.svg", blob: new Blob([result.svg], { type: "image/svg+xml" }) }],
      preview: { kind: "html", data: result.svg },
      metadata: { originalBytes: result.originalBytes, optimizedBytes: result.optimizedBytes, savedPercent: result.savedPercent },
      notice: `Removed: ${result.removed.join(", ")}.`,
    };
  }
  if (mode === "inspect") {
    const report = inspectSvg(source);
    const lines = [
      `Valid: ${report.valid ? "yes" : `no — ${report.error ?? "unknown error"}`}`,
      `Intrinsic size: ${report.dimensions.width || "auto"}×${report.dimensions.height || "auto"}`,
      `Bytes: ${report.bytes}`,
      `Elements: ${Object.entries(report.elements).map(([tag, count]) => `${tag}(${count})`).join(", ") || "none"}`,
      `Removed for safety: ${report.removed.join(", ") || "none"}`,
      `Warnings: ${report.warnings.join("; ") || "none"}`,
    ];
    return {
      text: lines.join("\n"),
      json: report,
      files: [{ name: "svg-inspector.txt", blob: new Blob([lines.join("\n")], { type: "text/plain" }) }],
      preview: { kind: "text", data: lines.join("\n") },
      metadata: { valid: report.valid, bytes: report.bytes, width: report.dimensions.width, height: report.dimensions.height },
    };
  }
  const safe = check.svg;
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(safe)}`;
  const html = `<figure style="margin:0"><img src="${encoded}" alt="Sanitised SVG preview" style="max-width:100%;max-height:70vh;background:#fff"><figcaption>${escapeHtml(check.report.removed.join(", ") || "No unsafe content removed")}</figcaption></figure>`;
  return {
    text: safe,
    html,
    preview: { kind: "html", data: html, caption: "Sanitised SVG" },
    metadata: { width: check.report.width, height: check.report.height, removed: check.report.removed.length },
    notice: check.report.removed.length ? `Removed for safety: ${check.report.removed.join(", ")}.` : undefined,
  };
};
export default impl;
