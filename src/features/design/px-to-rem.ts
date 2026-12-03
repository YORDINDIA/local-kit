import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "../images/helpers/canvas";
import { fluidClamp, num, spacingScale, str } from "./helpers/css";

function baseConvert(value: string, from: number, to: number): string {
  const negative = value.trim().startsWith("-");
  const parts = value.trim().replace(/^[-+]/, "").split(".");
  const integer = parts[0] || "0";
  if (!new RegExp(`^[0-9a-z]+$`, "i").test(integer)) throw new Error(`"${value}" is not a base-${from} number.`);
  let accumulator = BigInt(0);
  for (const char of integer.toLowerCase()) {
    const digit = Number.parseInt(char, 36);
    if (!Number.isFinite(digit) || digit >= from) throw new Error(`Digit "${char}" is not valid in base ${from}.`);
    accumulator = accumulator * BigInt(from) + BigInt(digit);
  }
  const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
  let output = "";
  if (accumulator === BigInt(0)) output = "0";
  while (accumulator > BigInt(0)) {
    output = digits[Number(accumulator % BigInt(to))] + output;
    accumulator /= BigInt(to);
  }
  let fractional = "";
  if (parts[1]) {
    let fraction = BigInt(0) * BigInt(to);
    let denominator = BigInt(1);
    for (const char of parts[1].toLowerCase()) {
      const digit = Number.parseInt(char, 36);
      if (!Number.isFinite(digit) || digit >= from) throw new Error(`Digit "${char}" is not valid in base ${from}.`);
      fraction = fraction * BigInt(from) + BigInt(digit);
      denominator *= BigInt(from);
    }
    let produced = "";
    for (let index = 0; index < 12 && fraction > BigInt(0); index++) {
      fraction *= BigInt(to);
      produced += digits[Number(fraction / denominator)];
      fraction %= denominator;
    }
    if (produced) fractional = `.${produced}`;
  }
  return `${negative ? "-" : ""}${output}${fractional}`;
}

const MODES = ["px-to-rem", "clamp-generator", "viewport-calculator", "grid-calculator", "golden-ratio", "number-base-converter", "aspect-ratio", "dpi-calculator", "resolution-calculator"];

// Nine measurement and conversion tools share this module via presets.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const requested = String(options.mode ?? "px-to-rem");
  const mode = MODES.includes(requested) ? requested : "px-to-rem";
  const root = num(options.root, 16, 1, 100);
  let lines: string[] = [];
  let metadata: Record<string, string | number | boolean> = { mode };

  if (mode === "px-to-rem") {
    const px = num(options.value ?? options.px, 24, -10000, 10000);
    lines = [`${px}px = ${(px / root).toFixed(4)}rem`, `${px}px = ${(px / 16).toFixed(4)}rem at 16px root`, `1rem = ${root}px`];
    metadata = { ...metadata, px, rem: Math.round((px / root) * 10000) / 10000 };
  } else if (mode === "clamp-generator") {
    const fluid = fluidClamp(num(options.minPx, 16), num(options.maxPx, 36), num(options.minVw, 360), num(options.maxVw, 1200), root);
    lines = [`clamp: ${fluid.clamp}`, `calc: ${fluid.calc}`, `Range: ${fluid.minPx}px at ${fluid.minVw}px -> ${fluid.maxPx}px at ${fluid.maxVw}px`];
    metadata = { ...metadata, clamp: fluid.clamp };
  } else if (mode === "viewport-calculator") {
    const vw = num(options.vw, 50, 0, 1000), viewport = num(options.viewportWidth, 1440, 1, 10000);
    const px = num(options.px, 720, 0, 100000);
    lines = [`${vw}vw at ${viewport}px viewport = ${((vw / 100) * viewport).toFixed(2)}px`, `${px}px = ${((px / viewport) * 100).toFixed(3)}vw at ${viewport}px viewport`, `vh: ${num(options.vh, 50, 0, 100)}vh at ${num(options.viewportHeight, 900, 1, 10000)}px = ${((num(options.vh, 50) / 100) * num(options.viewportHeight, 900)).toFixed(2)}px`];
    metadata = { ...metadata, pixels: Math.round((vw / 100) * viewport * 100) / 100 };
  } else if (mode === "grid-calculator") {
    const grid = num(options.grid, 8, 1, 200), value = num(options.value, 30, -10000, 10000);
    const snapped = Math.round(value / grid) * grid;
    lines = [`${value}px snapped to a ${grid}px grid = ${snapped}px`, `Nearest below: ${Math.floor(value / grid) * grid}px`, `Nearest above: ${Math.ceil(value / grid) * grid}px`, "", "Scale:", ...spacingScale(grid, 8, "px", root).map((item, index) => `${index + 1}: ${item}`)];
    metadata = { ...metadata, snapped };
  } else if (mode === "golden-ratio") {
    const phi = (1 + Math.sqrt(5)) / 2;
    const total = num(options.value, 1000, 1, 100000);
    const large = total / phi, small = total - large;
    lines = [`φ = ${phi.toFixed(6)}`, `${total} split by φ: large ${large.toFixed(2)}, small ${small.toFixed(2)}`, `Ratio large/small = ${(large / small).toFixed(6)}`, "", "Golden type scale:", ...[0, 1, 2, 3, 4, 5].map((step) => `step ${step}: ${(num(options.base, 16) * phi ** step).toFixed(2)}px`)];
    metadata = { ...metadata, phi: Math.round(phi * 1e6) / 1e6, large: Math.round(large * 100) / 100 };
  } else if (mode === "number-base-converter") {
    const value = str(options.value ?? input.text, "255").trim();
    const from = Math.max(2, Math.min(36, Math.round(num(options.from, 10, 2, 36))));
    lines = [`Input (base ${from}): ${value}`];
    for (const to of [2, 8, 10, 16]) lines.push(`base ${to}: ${baseConvert(value, from, to)}`);
    const custom = Math.round(num(options.to, 0, 0, 36));
    if (custom >= 2) lines.push(`base ${custom}: ${baseConvert(value, from, custom)}`);
    metadata = { ...metadata, from, input: value };
  } else if (mode === "aspect-ratio") {
    const width = num(options.width, 1920, 1, 100000), height = num(options.height, 1080, 1, 100000);
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const divisor = gcd(Math.round(width), Math.round(height)) || 1;
    const ratioW = Math.round(width) / divisor, ratioH = Math.round(height) / divisor;
    const targetH = num(options.targetHeight, 0, 0, 100000);
    lines = [`Aspect ratio: ${ratioW}:${ratioH}`, `Decimal: ${(width / height).toFixed(6)}`, `Percentage: ${((width / height) * 100).toFixed(2)}%`];
    if (targetH) lines.push(`At ${targetH}px height: width ${Math.round(targetH * width / height)}px`);
    metadata = { ...metadata, ratio: `${ratioW}:${ratioH}` };
  } else if (mode === "dpi-calculator") {
    const width = num(options.width, 3000, 1, 100000), height = num(options.height, 2000, 1, 100000);
    const dpi = num(options.dpi, 300, 1, 100000), inches = num(options.inches, 0, 0, 1000);
    const printW = inches ? width / inches : width / dpi;
    const printH = inches ? height / (inches * height / width) : height / dpi;
    lines = [`At ${dpi} DPI: ${printW.toFixed(2)} × ${printH.toFixed(2)} inches`, `At 300 DPI: ${(width / 300).toFixed(2)} × ${(height / 300).toFixed(2)} inches`, `At 150 DPI: ${(width / 150).toFixed(2)} × ${(height / 150).toFixed(2)} inches`, `Required DPI for ${num(options.targetInches, 8, 0.1, 100)}in width: ${(width / num(options.targetInches, 8, 0.1, 100)).toFixed(1)}`];
    metadata = { ...metadata, dpi, inches: Math.round(printW * 100) / 100 };
  } else {
    const width = num(options.width, 3840, 1, 100000), height = num(options.height, 2160, 1, 100000);
    const megapixels = (width * height) / 1_000_000;
    lines = [`Resolution: ${width} × ${height}`, `Megapixels: ${megapixels.toFixed(2)} MP`, `Aspect ratio: ${(width / height).toFixed(4)}:1`, `Pixel density at ${num(options.diagonal, 27, 1, 200)}in diagonal: ${(Math.hypot(width, height) / num(options.diagonal, 27, 1, 200)).toFixed(1)} PPI`];
    metadata = { ...metadata, megapixels: Math.round(megapixels * 100) / 100 };
  }
  const text = lines.join("\n");
  ctx.onProgress?.(100, "Calculated");
  return {
    text,
    preview: { kind: "text", data: text, caption: mode },
    html: `<pre style="font:14px/1.6 system-ui">${escapeHtml(text)}</pre>`,
    metadata,
  };
};
export default impl;
