// Dominant-colour extraction from ImageData. No default export.

import { checkCancelled, get2d, type CanvasLike } from "./canvas";
import { rgbToHex, rgbToHsl } from "./color";

export interface Swatch {
  hex: string;
  rgb: { r: number; g: number; b: number };
  percent: number;
  population: number;
}

export function extractPalette(canvas: CanvasLike, count = 5, signal?: AbortSignal): Swatch[] {
  checkCancelled(signal);
  const n = Math.max(1, Math.min(16, Math.round(count)));
  const { width, height } = canvas;
  const data = get2d(canvas, true).getImageData(0, 0, width, height).data;
  const bins = new Map<number, { r: number; g: number; b: number; population: number }>();
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 60000)));
  let sampled = 0;
  for (let y = 0; y < height; y += step) {
    if ((y & 127) === 0) checkCancelled(signal);
    for (let x = 0; x < width; x += step) {
      const p = (y * width + x) * 4;
      if (data[p + 3] < 128) continue;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const bin = bins.get(key) ?? { r: 0, g: 0, b: 0, population: 0 };
      bin.r += r; bin.g += g; bin.b += b; bin.population++;
      bins.set(key, bin);
      sampled++;
    }
  }
  if (!sampled) throw new Error("No visible pixels found in the image.");
  const candidates = [...bins.values()]
    .map((bin) => ({
      rgb: { r: Math.round(bin.r / bin.population), g: Math.round(bin.g / bin.population), b: Math.round(bin.b / bin.population) },
      population: bin.population,
    }))
    .sort((a, b) => b.population - a.population);
  const selected: typeof candidates = [];
  for (const candidate of candidates) {
    if (selected.length >= n) break;
    const tooClose = selected.some((other) =>
      Math.hypot(other.rgb.r - candidate.rgb.r, other.rgb.g - candidate.rgb.g, other.rgb.b - candidate.rgb.b) < 48);
    if (!tooClose) selected.push(candidate);
  }
  for (const candidate of candidates) {
    if (selected.length >= n) break;
    if (!selected.includes(candidate)) selected.push(candidate);
  }
  return selected.map((entry) => ({
    hex: rgbToHex(entry.rgb),
    rgb: entry.rgb,
    percent: Math.round((entry.population / sampled) * 1000) / 10,
    population: entry.population,
  }));
}

export function swatchCss(swatches: Swatch[]): string {
  return swatches.map((swatch) => `--${swatch.hex.slice(1)}: ${swatch.hex};`).join("\n");
}

export function describeSwatches(swatches: Swatch[]): string {
  return swatches.map((swatch) => {
    const hsl = rgbToHsl(swatch.rgb);
    return `${swatch.hex} — hue ${Math.round(hsl.h)}°, saturation ${Math.round(hsl.s)}%, ${swatch.percent}% of sampled pixels`;
  }).join("\n");
}
