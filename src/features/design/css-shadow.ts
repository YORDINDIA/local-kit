import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "../images/helpers/canvas";
import {
  borderRadius, boxShadow, buttonCss, FONT_PAIRS, fluidClamp, glassCss, meshGradientCss,
  neoBrutalCss, neoCss, num, patternCss, radialGradient, spacingScale, str, textShadow,
  typeScale, blobCss, linearGradient,
} from "./helpers/css";

const MODES = [
  "css-shadow", "border-radius", "type-scale", "spacing-calculator", "text-shadow-generator",
  "glassmorphism-generator", "neumorphism-generator", "neo-brutalism-generator",
  "css-button-generator", "css-blob-generator", "responsive-font-calculator",
];

function preview(css: string, title: string): string {
  return `<div style="font:14px system-ui"><h3>${escapeHtml(title)}</h3><div style="padding:40px;background:#f1eee6;display:grid;place-items:center"><div style="width:180px;height:110px;display:grid;place-items:center;background:#fffdf7;border:1px solid #d6d0c3;border-radius:12px">Preview</div></div><pre style="white-space:pre-wrap">${escapeHtml(css)}</pre></div>`;
}

// Eleven CSS-generator tools are presets of this module.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const requested = String(options.mode ?? "css-shadow");
  const mode = MODES.includes(requested) ? requested : "css-shadow";
  let css = "";
  let title = "CSS generator";
  if (mode === "css-shadow") {
    const layers = Array.isArray(options.layers) ? options.layers as Array<Record<string, unknown>> : [{ x: 0, y: 12, blur: 32, spread: -8, color: "rgba(18,24,38,0.28)" }];
    css = `box-shadow: ${boxShadow(layers)};`;
  } else if (mode === "border-radius") {
    css = `border-radius: ${borderRadius({
      tl: num(options.tl, 16), tr: num(options.tr, 16), br: num(options.br, 16), bl: num(options.bl, 16),
    }, str(options.unit, "px"))};`;
  } else if (mode === "type-scale") {
    const scale = typeScale(num(options.base, 16), num(options.ratio, 1.25), num(options.steps, 8));
    css = scale.map((item) => `--step-${item.step}: ${item.css}; /* ${item.px}px */`).join("\n");
  } else if (mode === "spacing-calculator") {
    css = spacingScale(num(options.base, 8), num(options.steps, 8)).map((value, index) => `--space-${index + 1}: ${value};`).join("\n");
  } else if (mode === "text-shadow-generator") {
    const layers = Array.isArray(options.layers) ? options.layers as Array<Record<string, unknown>> : [
      { x: 2, y: 3, blur: 0, color: "#111827" }, { x: 5, y: 7, blur: 12, color: "rgba(0,0,0,0.35)" },
    ];
    css = `text-shadow: ${textShadow(layers)};`;
  } else if (mode === "glassmorphism-generator") {
    css = glassCss(options);
  } else if (mode === "neumorphism-generator") {
    css = neoCss({ ...options, mode: str(options.shape, "flat") });
  } else if (mode === "neo-brutalism-generator") {
    css = neoBrutalCss(options);
  } else if (mode === "css-button-generator") {
    css = buttonCss(str(options.variant, "solid"), options);
  } else if (mode === "css-blob-generator") {
    css = blobCss(num(options.seed, 1), num(options.points, 8));
  } else if (mode === "responsive-font-calculator") {
    const fluid = fluidClamp(num(options.minPx, 16), num(options.maxPx, 36), num(options.minVw, 360), num(options.maxVw, 1200));
    css = `font-size: ${fluid.clamp}; /* ${fluid.calc} */`;
  }
  ctx.onProgress?.(100, "CSS generated");
  const pairs = mode === "type-scale" ? `\n\n/* Suggested pairing: ${FONT_PAIRS[0].heading} + ${FONT_PAIRS[0].body} */` : "";
  return {
    text: css + pairs,
    html: preview(css, mode),
    preview: { kind: "html", data: preview(css, mode), caption: mode },
    metadata: { mode, bytes: new TextEncoder().encode(css).length },
  };
};
export default impl;
