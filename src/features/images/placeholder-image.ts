import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, escapeHtml, get2d, makeCanvas, parseFormat, parseNumber, requireEncodeFormat } from "./helpers/canvas";
import { cssColor } from "./helpers/color";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const width = Math.max(1, Math.min(16384, Math.round(parseNumber(options.width, 1200, 1, 16384))));
  const height = Math.max(1, Math.min(16384, Math.round(parseNumber(options.height, 630, 1, 16384))));
  const label = String(options.text ?? `${width} × ${height}`).slice(0, 80);
  const background = String(options.background ?? "#e9e5dc");
  const color = String(options.color ?? "#2a3542");
  if (String(options.format ?? "png").toLowerCase() === "svg") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${escapeHtml(background)}"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${Math.max(12, Math.round(width / 18))}" fill="${escapeHtml(color)}">${escapeHtml(label)}</text></svg>`;
    return {
      files: [{ name: `placeholder-${width}x${height}.svg`, blob: new Blob([svg], { type: "image/svg+xml" }) }],
      text: svg,
      preview: { kind: "html", data: svg },
      metadata: { width, height, format: "svg" },
    };
  }
  const format = parseFormat(options.format, "png");
  await requireEncodeFormat(format);
  const canvas = makeCanvas(width, height);
  const context = get2d(canvas);
  context.fillStyle = cssColor(background);
  context.fillRect(0, 0, width, height);
  context.strokeStyle = cssColor(color);
  context.globalAlpha = 0.12;
  context.lineWidth = Math.max(1, width / 400);
  for (let x = 0; x < width; x += Math.max(40, width / 16)) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke();
  }
  for (let y = 0; y < height; y += Math.max(40, height / 16)) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke();
  }
  context.globalAlpha = 1;
  context.fillStyle = cssColor(color);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `600 ${Math.max(12, Math.round(Math.min(width, height) / 8))}px system-ui, sans-serif`;
  context.fillText(label, width / 2, height / 2, width * 0.9);
  const blob = await canvasToBlob(canvas, format, parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal);
  return {
    files: [{ name: `placeholder-${width}x${height}.${format === "jpeg" ? "jpg" : format}`, blob }],
    preview: { kind: "image", data: blob, mime: blob.type, caption: label },
    metadata: { width, height, format },
  };
};
export default impl;
