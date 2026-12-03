import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, escapeHtml, get2d, makeCanvas, parseNumber } from "../images/helpers/canvas";
import { highlightCode } from "./helpers/render";

// Code to Image and Open Graph Image (source: og) share this module.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const og = String(options.source ?? "") === "og";
  const code = String(input.text ?? options.code ?? "").trim();
  if (!code) throw new Error("Paste code or text to render as an image.");
  const width = Math.max(320, Math.min(4096, Math.round(parseNumber(options.width, og ? 1200 : 900, 320, 4096))));
  const height = Math.max(200, Math.min(4096, Math.round(parseNumber(options.height, og ? 630 : 480, 200, 4096))));
  const padding = Math.max(12, Math.min(200, parseNumber(options.padding, og ? 72 : 40, 12, 200)));
  const fontSize = Math.max(9, Math.min(64, parseNumber(options.fontSize, og ? 34 : 18, 9, 64)));
  const lineHeight = fontSize * 1.5;
  const canvas = makeCanvas(width, height);
  const context = get2d(canvas);
  context.fillStyle = String(options.background ?? "#111820");
  context.fillRect(0, 0, width, height);
  const accentWidth = Math.max(4, Math.round(width / 100));
  context.fillStyle = String(options.accent ?? "#ff8a5b");
  context.fillRect(0, 0, accentWidth, height);
  const title = String(options.title ?? "").trim();
  let y = padding;
  if (title) {
    context.fillStyle = "#f4f7fa";
    context.font = `700 ${Math.round(fontSize * 1.6)}px system-ui, sans-serif`;
    context.textBaseline = "top";
    context.fillText(title, padding, y, width - padding * 2);
    y += fontSize * 2.4;
  }
  context.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  const lines = code.split(/\r?\n/);
  const maxLines = Math.max(1, Math.floor((height - y - padding) / lineHeight));
  for (let index = 0; index < Math.min(lines.length, maxLines); index++) {
    if ((index & 63) === 0) ctx.onProgress?.(20 + (index / Math.min(lines.length, maxLines)) * 60, `Line ${index + 1}`);
    const tokens = highlightCode(lines[index]);
    let x = padding;
    for (const token of tokens) {
      context.fillStyle = token.color;
      context.fillText(token.text, x, y, width - padding * 2 - x);
      x += context.measureText(token.text).width;
      if (x > width - padding) break;
    }
    y += lineHeight;
  }
  if (lines.length > maxLines) {
    context.fillStyle = "#8b98a8";
    context.fillText(`… ${lines.length - maxLines} more line(s)`, padding, Math.min(height - padding - lineHeight, y), width - padding * 2);
  }
  const blob = await canvasToBlob(canvas, "png", 1, ctx.signal);
  const html = `<pre style="font:14px/1.6 ui-monospace,monospace;background:#111820;color:#d7dee8;padding:16px;border-radius:8px">${escapeHtml(code)}</pre>`;
  ctx.onProgress?.(100, "Rendered");
  return {
    files: [{ name: og ? "og-image.png" : "code-image.png", blob }],
    preview: { kind: "image", data: blob, mime: blob.type, caption: `${width}×${height}` },
    html,
    metadata: { width, height, source: og ? "og" : "code", lines: lines.length, fontSize },
  };
};
export default impl;
