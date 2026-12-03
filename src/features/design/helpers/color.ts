// Colour conversion and palette maths for the design family. No DOM access.
// Reuses the small primitives from the images family. No default export.

import {
  clamp, contrastRatio, hexToRgb, hslToRgb, parseColor, rgbToHex, rgbToHsl,
  type RGB, type HSL,
} from "../../images/helpers/color";

export { clamp, contrastRatio, hexToRgb, hslToRgb, parseColor, rgbToHex, rgbToHsl };
export type { RGB, HSL };

export interface HSV { h: number; s: number; v: number }
export interface OKLCH { l: number; c: number; h: number }

const cbrt = (value: number) => Math.cbrt(value);

export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);
  }
  if (h < 0) h += 360;
  return { h: Math.round(h * 100) / 100, s: max === 0 ? 0 : (delta / max) * 100, v: max * 100 };
}

export function hsvToRgb({ h, s, v }: HSV): RGB {
  const sn = clamp(s / 100, 0, 1), vn = clamp(v / 100, 0, 1);
  const c = vn * sn;
  const x = c * (1 - Math.abs(((((h % 360) + 360) % 360) / 60) % 2 - 1));
  const m = vn - c;
  const hp = (((h % 360) + 360) % 360) / 60;
  const channels: [number, number, number] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0]
    : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  return { r: Math.round((channels[0] + m) * 255), g: Math.round((channels[1] + m) * 255), b: Math.round((channels[2] + m) * 255) };
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel: number): number {
  const c = clamp(channel, 0, 1);
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
}

export function rgbToOklch(rgb: RGB): OKLCH {
  const r = srgbToLinear(rgb.r), g = srgbToLinear(rgb.g), b = srgbToLinear(rgb.b);
  const l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return {
    l: Math.round(L * 10000) / 100,
    c: Math.round(c * 10000) / 10000,
    h: Math.round(h * 100) / 100,
  };
}

export function oklchToRgb({ l, c, h }: OKLCH): RGB {
  const L = clamp(l / 100, 0, 1);
  const chroma = Math.max(0, c);
  const rad = ((h % 360) * Math.PI) / 180;
  const a = chroma * Math.cos(rad), bb = chroma * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bb;
  const lin = {
    r: 4.0767416621 * l_ ** 3 - 3.3077115913 * m_ ** 3 + 0.2309699292 * s_ ** 3,
    g: -1.2684380046 * l_ ** 3 + 2.6097574011 * m_ ** 3 - 0.3413193965 * s_ ** 3,
    b: -0.0041960863 * l_ ** 3 - 0.7034186147 * m_ ** 3 + 1.707614701 * s_ ** 3,
  };
  return {
    r: Math.round(clamp(linearToSrgb(lin.r), 0, 255)),
    g: Math.round(clamp(linearToSrgb(lin.g), 0, 255)),
    b: Math.round(clamp(linearToSrgb(lin.b), 0, 255)),
  };
}

export function oklchCss({ l, c, h }: OKLCH): string {
  return `oklch(${(l / 100).toFixed(3)} ${c.toFixed(4)} ${Math.round(h)}deg)`;
}

export interface ColorConversions {
  hex: string;
  rgb: string;
  hsl: string;
  hsv: string;
  oklch: string;
  css: string;
}

export function convertColor(input: string): ColorConversions {
  const rgb = parseColor(input, "#3366cc");
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const oklch = rgbToOklch(rgb);
  const hex = rgbToHex(rgb);
  return {
    hex,
    rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`,
    hsv: `hsv(${Math.round(hsv.h)}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`,
    oklch: oklchCss(oklch),
    css: `--color: ${hex};`,
  };
}

export type Harmony = "complementary" | "analogous" | "triadic" | "tetradic" | "split-complementary" | "monochromatic";

export const HARMONIES: Harmony[] = ["complementary", "analogous", "triadic", "tetradic", "split-complementary", "monochromatic"];

export function harmonyPalette(hex: string, harmony: Harmony, count = 5): string[] {
  const hsl = rgbToHsl(parseColor(hex, "#3366cc"));
  const offsets: Record<Harmony, number[]> = {
    complementary: [0, 180],
    analogous: [-30, -15, 0, 15, 30],
    triadic: [0, 120, 240],
    tetradic: [0, 90, 180, 270],
    "split-complementary": [0, 150, 210],
    monochromatic: [0, 0, 0, 0, 0],
  };
  const hueOffsets = offsets[harmony] ?? offsets.analogous;
  const colors: string[] = [];
  for (let index = 0; index < Math.max(1, Math.min(12, count)); index++) {
    const offset = hueOffsets[index % hueOffsets.length];
    const lightness = harmony === "monochromatic"
      ? clamp(15 + index * (70 / Math.max(1, count - 1)), 5, 95)
      : clamp(hsl.l + (index >= hueOffsets.length ? -12 : 0), 8, 92);
    const saturation = harmony === "monochromatic" ? hsl.s : clamp(hsl.s + (index >= hueOffsets.length ? 6 : 0), 4, 100);
    colors.push(rgbToHex(hslToRgb({ h: hsl.h + offset, s: saturation, l: lightness })));
  }
  return colors;
}

export interface ShadeScale {
  step: number;
  hex: string;
  hsl: string;
  oklch: string;
}

export function shadeScale(hex: string, steps = 10): ShadeScale[] {
  const rgb = parseColor(hex, "#3366cc");
  const count = Math.max(2, Math.min(20, Math.round(steps)));
  return Array.from({ length: count }, (_, index) => {
    const mixWith = index < count / 2 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
    const t = index < count / 2 ? 1 - index / (count / 2 - 1 || 1) : (index - count / 2 + 1) / (count - count / 2 - 1 || 1);
    const mixed: RGB = {
      r: rgb.r + (mixWith.r - rgb.r) * t,
      g: rgb.g + (mixWith.g - rgb.g) * t,
      b: rgb.b + (mixWith.b - rgb.b) * t,
    };
    const l = rgbToOklch(mixed);
    return {
      step: (index + 1) * 100,
      hex: rgbToHex(mixed),
      hsl: `${Math.round(rgbToHsl(mixed).h)} ${Math.round(rgbToHsl(mixed).s)}% ${Math.round(rgbToHsl(mixed).l)}%`,
      oklch: oklchCss(l),
    };
  });
}

/** Brettel/Viénot-style matrices used by the colour-blindness simulators. */
const CB_MATRICES: Record<string, number[][]> = {
  protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
  deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
  tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
  protanomaly: [[0.817, 0.183, 0], [0.333, 0.667, 0], [0, 0.125, 0.875]],
  deuteranomaly: [[0.8, 0.2, 0], [0.258, 0.742, 0], [0, 0.142, 0.858]],
  tritanomaly: [[0.967, 0.033, 0], [0, 0.733, 0.267], [0, 0.183, 0.817]],
  achromatopsia: [[0.299, 0.587, 0.114], [0.299, 0.587, 0.114], [0.299, 0.587, 0.114]],
};

export const CB_TYPES = Object.keys(CB_MATRICES);

export function simulateColor(input: string, type = "deuteranopia"): RGB {
  const matrix = CB_MATRICES[type.toLowerCase()] ?? CB_MATRICES.deuteranopia;
  const rgb = parseColor(input);
  const channels = [rgb.r, rgb.g, rgb.b];
  return {
    r: Math.round(clamp(matrix[0][0] * channels[0] + matrix[0][1] * channels[1] + matrix[0][2] * channels[2], 0, 255)),
    g: Math.round(clamp(matrix[1][0] * channels[0] + matrix[1][1] * channels[1] + matrix[1][2] * channels[2], 0, 255)),
    b: Math.round(clamp(matrix[2][0] * channels[0] + matrix[2][1] * channels[1] + matrix[2][2] * channels[2], 0, 255)),
  };
}

export interface WcagResult {
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
  nonText: boolean;
}

export function wcag(foreground: string, background: string): WcagResult {
  const ratio = contrastRatio(parseColor(foreground), parseColor(background));
  return {
    ratio: Math.round(ratio * 100) / 100,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
    nonText: ratio >= 3,
  };
}

/** Suggest a foreground that meets AA for a background by walking lightness. */
export function accessibleForeground(background: string): string {
  const bg = parseColor(background);
  const candidates = ["#ffffff", "#111111", "#000000", "#f8fafc", "#0b1120"];
  const best = candidates.sort((a, b) => contrastRatio(parseColor(b), bg) - contrastRatio(parseColor(a), bg))[0];
  return best;
}
