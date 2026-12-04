import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, escapeHtml, makeCanvas, parseNumber } from "../images/helpers/canvas";
import { backgroundCss, conicGradient, noiseSvg, patternCss, linearGradient, radialGradient } from "./helpers/css";
import { renderBackground } from "./helpers/render";

const CSS_MODES = new Set(["css-pattern-generator", "gradient-generator", "css-noise-generator"]);

// Background Generator plus mesh, pattern, noise, gradient and CSS pattern presets.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const requested = String(options.mode ?? "background-generator");
  const mode = requested;
  const width = Math.max(1, Math.min(16384, Math.round(parseNumber(options.width, 1920, 1, 16384))));
  const height = Math.max(1, Math.min(16384, Math.round(parseNumber(options.height, 1080, 1, 16384))));
  if (CSS_MODES.has(mode)) {
    let css: string;
    if (mode === "css-pattern-generator") {
      css = patternCss(String(options.pattern ?? "dots"), Array.isArray(options.colors) ? options.colors.map(String) : ["#1d2430", "#f6f3ec"], parseNumber(options.size, 24, 2, 500));
    } else if (mode === "gradient-generator") {
      const colors = Array.isArray(options.colors) ? options.colors.map(String) : ["#ff8a5b", "#3b82f6"];
      const gradientType = String(options.type ?? "linear");
      const angle = parseNumber(options.angle, 135, 0, 360);
      css = gradientType === "radial"
        ? `background: ${radialGradient(colors)};`
        : gradientType === "conic"
          ? `background: ${conicGradient(colors, angle)};`
          : `background: ${linearGradient(colors, angle)};`;
    } else {
      const svg = noiseSvg(options);
      css = `background-image: url("data:image/svg+xml,${encodeURIComponent(svg)}");`;
    }
    const html = `<div style="height:220px;border-radius:12px;${css.replace(/\n/g, " ")}"></div><pre style="white-space:pre-wrap">${escapeHtml(css)}</pre>`;
    ctx.onProgress?.(100, "CSS ready");
    return {
      text: css, html,
      preview: { kind: "html", data: html, caption: mode },
      metadata: { mode, cssBytes: new TextEncoder().encode(css).length },
    };
  }
  const canvas = makeCanvas(width, height);
  const renderMode = mode === "background-generator" ? String(options.style ?? "wallpaper") : mode;
  renderBackground(canvas, renderMode, options, ctx.signal);
  ctx.onProgress?.(80, "Background rendered");
  const blob = await canvasToBlob(canvas, "png", 1, ctx.signal);
  const css = backgroundCss(renderMode === "mesh-gradient-generator" ? "mesh" : renderMode === "noise-texture-generator" ? "noise" : renderMode === "pattern-generator" ? "pattern" : "linear", options);
  return {
    files: [{ name: `background-${width}x${height}.png`, blob }],
    text: css,
    preview: { kind: "image", data: blob, mime: blob.type, caption: `${width}×${height}` },
    metadata: { mode: renderMode, width, height, bytes: blob.size },
  };
};
export default impl;
