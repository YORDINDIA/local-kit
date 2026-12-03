import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "../images/helpers/canvas";
import {
  accessibleForeground, convertColor, harmonyPalette, HARMONIES, parseColor, rgbToHex,
  rgbToOklch, shadeScale, wcag, type Harmony,
} from "./helpers/color";

// Color Picker and Palette Generator share this module.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const base = String(input.text ?? options.color ?? "#3366cc").trim() || "#3366cc";
  const conversions = convertColor(base);
  const on = accessibleForeground(base);
  const ratio = wcag(on, base);
  if (String(options.mode ?? "") === "palette") {
    const harmony = String(options.harmony ?? "analogous") as Harmony;
    if (!HARMONIES.includes(harmony)) throw new Error(`Unknown harmony "${harmony}". Use ${HARMONIES.join(", ")}.`);
    const count = Math.max(1, Math.min(12, Math.round(Number(options.count) || 5)));
    const colors = harmonyPalette(base, harmony, count);
    const scale = shadeScale(base, Math.max(2, Math.min(20, Math.round(Number(options.steps) || 10))));
    const swatches = [...colors, ...scale.map((item) => item.hex)];
    const html = `<div style="display:flex;flex-wrap:wrap;gap:8px">${swatches.map((color) =>
      `<div style="width:88px;text-align:center;font:12px system-ui"><div style="height:88px;background:${escapeHtml(color)}"></div><code>${escapeHtml(color)}</code></div>`).join("")}</div>`;
    const text = [
      `Harmony: ${harmony}`,
      `Palette: ${colors.join(", ")}`,
      "",
      `Scale of ${base}:`,
      ...scale.map((item) => `${item.step}: ${item.hex} (${item.oklch})`),
    ].join("\n");
    ctx.onProgress?.(100, "Palette ready");
    return {
      text,
      html,
      json: { base, harmony, colors, scale },
      preview: { kind: "html", data: html, caption: `${colors.length} harmonies + ${scale.length} shades` },
      metadata: { base, harmony, colors: colors.length, steps: scale.length },
    };
  }
  const oklch = rgbToOklch(parseColor(base));
  const lines = [
    `Input: ${base}`,
    `HEX: ${conversions.hex}`,
    `RGB: ${conversions.rgb}`,
    `HSL: ${conversions.hsl}`,
    `HSV: ${conversions.hsv}`,
    `OKLCH: ${conversions.oklch}`,
    `CSS: ${conversions.css}`,
    "",
    `Accessible text on ${conversions.hex}: ${on} (${ratio.ratio}:1)`,
  ];
  const html = `<div style="display:grid;gap:12px;font:14px system-ui"><div style="height:96px;background:${escapeHtml(conversions.hex)};color:${escapeHtml(on)};display:grid;place-items:center;border-radius:12px">${escapeHtml(conversions.hex)}</div><pre>${escapeHtml(lines.join("\n"))}</pre><dl><dt>OKLCH L</dt><dd>${oklch.l}%</dd><dt>OKLCH C</dt><dd>${oklch.c}</dd><dt>OKLCH H</dt><dd>${oklch.h}°</dd></dl></div>`;
  return {
    text: lines.join("\n"),
    html,
    json: { input: base, ...conversions, oklch, accessibleForeground: on, contrast: ratio.ratio },
    preview: { kind: "html", data: html, caption: "Colour conversions" },
    metadata: { hex: conversions.hex, oklch: conversions.oklch, contrast: ratio.ratio },
  };
};
export default impl;
