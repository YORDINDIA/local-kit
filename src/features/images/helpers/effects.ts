// Pixel effects used by image-effects, image-filters and every single-effect
// tool. All work on ImageData so the code runs in a worker. No default export.

import type { ToolRunContext } from "../../../core/types";
import { checkCancelled, clampByte, get2d, pixelPass, type CanvasLike } from "./canvas";
import { hslToRgb, parseColor, rgbToHsl } from "./color";

export const EFFECT_NAMES = [
  "grayscale", "sepia", "invert", "duotone", "posterize", "threshold", "emboss",
  "edges", "sketch", "halftone", "pixelate", "colorize", "vignette", "grain",
  "blur", "sharpen", "gamma", "hue", "solarize", "colorblind",
  "noir", "warm", "matte", "cool", "vintage", "faded",
] as const;

export type EffectName = (typeof EFFECT_NAMES)[number];

export interface EffectOptions {
  amount?: number;
  levels?: number;
  threshold?: number;
  radius?: number;
  size?: number;
  angle?: number;
  color?: string;
  shadow?: string;
  highlight?: string;
  gamma?: number;
  hue?: number;
  type?: string;
  monochrome?: boolean;
  strength?: number;
}

type Pixels = Uint8ClampedArray;

function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function setGray(data: Pixels, index: number, value: number): void {
  const v = clampByte(value);
  data[index] = v;
  data[index + 1] = v;
  data[index + 2] = v;
}

function num(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

const LOOK_STRENGTH: Record<string, number> = { subtle: 0.5, default: 1, strong: 1.5 };

/** Strength from the Intensity (0 to 100) and Look (subtle, default, strong) controls. */
export function effectStrength(options: Record<string, unknown>): number {
  const intensity = Math.min(100, Math.max(0, num(options.intensity, 100)));
  const look = LOOK_STRENGTH[String(options.preset ?? "default")] ?? 1;
  return (intensity / 100) * look;
}

function convolve(
  data: Pixels, width: number, height: number,
  kernel: number[], divisor = 1, bias = 0, signal?: AbortSignal,
): void {
  const source = new Uint8ClampedArray(data);
  const side = Math.round(Math.sqrt(kernel.length));
  const half = Math.floor(side / 2);
  for (let y = 0; y < height; y++) {
    if ((y & 63) === 0) checkCancelled(signal);
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = 0; ky < side; ky++) {
        for (let kx = 0; kx < side; kx++) {
          const px = Math.min(width - 1, Math.max(0, x + kx - half));
          const py = Math.min(height - 1, Math.max(0, y + ky - half));
          const weight = kernel[ky * side + kx];
          const idx = (py * width + px) * 4;
          r += source[idx] * weight;
          g += source[idx + 1] * weight;
          b += source[idx + 2] * weight;
        }
      }
      const out = (y * width + x) * 4;
      data[out] = clampByte(r / divisor + bias);
      data[out + 1] = clampByte(g / divisor + bias);
      data[out + 2] = clampByte(b / divisor + bias);
    }
  }
}

function boxBlur(data: Pixels, width: number, height: number, radius: number, signal?: AbortSignal): void {
  const r = Math.max(0, Math.min(40, Math.round(radius)));
  if (r === 0) return;
  const window = r * 2 + 1;
  let src = new Uint8ClampedArray(data);
  let dst = new Uint8ClampedArray(data.length);
  // Horizontal pass.
  for (let y = 0; y < height; y++) {
    if ((y & 63) === 0) checkCancelled(signal);
    const row = y * width * 4;
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += src[row + Math.min(width - 1, Math.max(0, x)) * 4 + c];
      for (let x = 0; x < width; x++) {
        dst[row + x * 4 + c] = sum / window;
        const outgoing = Math.min(width - 1, Math.max(0, x - r));
        const incoming = Math.min(width - 1, Math.max(0, x + r + 1));
        sum += src[row + incoming * 4 + c] - src[row + outgoing * 4 + c];
      }
    }
  }
  // Vertical pass.
  src = dst;
  dst = new Uint8ClampedArray(data.length);
  for (let x = 0; x < width; x++) {
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += src[Math.min(height - 1, Math.max(0, y)) * width * 4 + x * 4 + c];
      for (let y = 0; y < height; y++) {
        if ((y & 255) === 0) checkCancelled(signal);
        dst[(y * width + x) * 4 + c] = sum / window;
        const outgoing = Math.min(height - 1, Math.max(0, y - r));
        const incoming = Math.min(height - 1, Math.max(0, y + r + 1));
        sum += src[incoming * width * 4 + x * 4 + c] - src[outgoing * width * 4 + x * 4 + c];
      }
    }
  }
  data.set(dst);
}

function colorblindMatrix(type: string): number[][] | null {
  switch (type.toLowerCase().replace(/[-_ ]/g, "")) {
    case "protanopia": case "protan":
      return [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]];
    case "deuteranopia": case "deuteran":
      return [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]];
    case "tritanopia": case "tritan":
      return [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]];
    case "protanomaly":
      return [[0.817, 0.183, 0], [0.333, 0.667, 0], [0, 0.125, 0.875]];
    case "deuteranomaly":
      return [[0.8, 0.2, 0], [0.258, 0.742, 0], [0, 0.142, 0.858]];
    case "tritanomaly":
      return [[0.967, 0.033, 0], [0, 0.733, 0.267], [0, 0.183, 0.817]];
    case "achromatopsia": case "achroma": case "monochrome":
      return [[0.299, 0.587, 0.114], [0.299, 0.587, 0.114], [0.299, 0.587, 0.114]];
    default:
      return null;
  }
}

export function applyEffectToPixels(
  data: Pixels, width: number, height: number, effect: string, options: EffectOptions = {}, signal?: AbortSignal,
): void {
  const strength = options.strength;
  if (strength !== undefined && strength !== 1) {
    // Blend the effect result with the source. Values above 1 push past the effect.
    const original = new Uint8ClampedArray(data);
    applyEffectToPixels(data, width, height, effect, { ...options, strength: undefined }, signal);
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) data[i + c] = clampByte(original[i + c] + (data[i + c] - original[i + c]) * strength);
    }
    return;
  }
  const amount = num(options.amount, 1);
  checkCancelled(signal);
  switch (effect) {
    case "grayscale": case "noir": {
      for (let i = 0; i < data.length; i += 4) {
        if ((i & 16383) === 0) checkCancelled(signal);
        const gray = luma(data[i], data[i + 1], data[i + 2]);
        setGray(data, i, gray);
      }
      if (effect === "noir") {
        for (let i = 0; i < data.length; i += 4) {
          const v = data[i];
          const boosted = Math.min(255, Math.max(0, (v - 128) * 1.12 + 128));
          data[i] = clampByte(boosted * 0.96);
          data[i + 1] = clampByte(boosted * 0.98);
          data[i + 2] = clampByte(boosted * 1.04);
        }
      }
      break;
    }
    case "sepia": case "warm": {
      const strength = effect === "warm" ? Math.min(1, Math.max(0, amount * 0.45)) : Math.min(1, Math.max(0, amount));
      for (let i = 0; i < data.length; i += 4) {
        if ((i & 16383) === 0) checkCancelled(signal);
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const tr = Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b);
        const tg = Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b);
        const tb = Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b);
        data[i] = r + (tr - r) * strength;
        data[i + 1] = g + (tg - g) * strength;
        data[i + 2] = b + (tb - b) * strength;
      }
      break;
    }
    case "invert": case "solarize": {
      const cutoff = num(options.threshold, 128);
      for (let i = 0; i < data.length; i += 4) {
        if ((i & 16383) === 0) checkCancelled(signal);
        for (let c = 0; c < 3; c++) {
          const value = data[i + c];
          const active = effect === "invert" ? true : value >= cutoff;
          data[i + c] = active ? 255 - value : value;
        }
      }
      break;
    }
    case "duotone": {
      const shadow = parseColor(options.shadow ?? "#101426");
      const highlight = parseColor(options.highlight ?? "#ffd27f");
      for (let i = 0; i < data.length; i += 4) {
        const t = luma(data[i], data[i + 1], data[i + 2]) / 255;
        data[i] = shadow.r + (highlight.r - shadow.r) * t;
        data[i + 1] = shadow.g + (highlight.g - shadow.g) * t;
        data[i + 2] = shadow.b + (highlight.b - shadow.b) * t;
      }
      break;
    }
    case "posterize": {
      const levels = Math.max(2, Math.min(32, Math.round(num(options.levels, 4))));
      const step = 255 / (levels - 1);
      for (let i = 0; i < data.length; i += 4) {
        for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] / step) * step;
      }
      break;
    }
    case "threshold": {
      const cutoff = num(options.threshold, 128);
      for (let i = 0; i < data.length; i += 4) {
        const v = luma(data[i], data[i + 1], data[i + 2]) >= cutoff ? 255 : 0;
        setGray(data, i, v);
      }
      break;
    }
    case "emboss":
      convolve(data, width, height, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128, signal);
      break;
    case "sharpen":
      convolve(data, width, height, [0, -1, 0, -1, 5, -1, 0, -1, 0], 1, 0, signal);
      break;
    case "edges": {
      const source = new Uint8ClampedArray(data);
      const gray = (x: number, y: number) => {
        const idx = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4;
        return luma(source[idx], source[idx + 1], source[idx + 2]);
      };
      for (let y = 0; y < height; y++) {
        if ((y & 63) === 0) checkCancelled(signal);
        for (let x = 0; x < width; x++) {
          const gx = -gray(x - 1, y - 1) + gray(x + 1, y - 1)
            - 2 * gray(x - 1, y) + 2 * gray(x + 1, y)
            - gray(x - 1, y + 1) + gray(x + 1, y + 1);
          const gy = -gray(x - 1, y - 1) - 2 * gray(x, y - 1) - gray(x + 1, y - 1)
            + gray(x - 1, y + 1) + 2 * gray(x, y + 1) + gray(x + 1, y + 1);
          setGray(data, (y * width + x) * 4, Math.hypot(gx, gy));
        }
      }
      break;
    }
    case "sketch": {
      const gray = new Uint8ClampedArray(data.length);
      for (let i = 0; i < data.length; i += 4) {
        const v = luma(data[i], data[i + 1], data[i + 2]);
        setGray(gray, i, v);
      }
      boxBlur(gray, width, height, Math.max(1, Math.round(num(options.radius, 2))), signal);
      for (let i = 0; i < data.length; i += 4) {
        const tone = gray[i];
        const inverted = 255 - tone;
        const dodge = tone === 255 ? 255 : Math.min(255, (inverted * 255) / (255 - tone));
        setGray(data, i, dodge);
      }
      break;
    }
    case "halftone": {
      const cell = Math.max(2, Math.min(64, Math.round(num(options.size, 8))));
      const angle = (num(options.angle, 15) * Math.PI) / 180;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      for (let y = 0; y < height; y++) {
        if ((y & 63) === 0) checkCancelled(signal);
        for (let x = 0; x < width; x++) {
          const cx = Math.floor(x / cell) * cell + cell / 2;
          const cy = Math.floor(y / cell) * cell + cell / 2;
          const dx = x - cx, dy = y - cy;
          const rx = dx * cos + dy * sin, ry = -dx * sin + dy * cos;
          const sx = Math.round(cx + rx - ry * 0), sy = Math.round(cy + ry);
          const idx = (Math.min(height - 1, Math.max(0, sy)) * width + Math.min(width - 1, Math.max(0, sx))) * 4;
          const lum = luma(data[idx], data[idx + 1], data[idx + 2]) / 255;
          const radius = (1 - lum) * cell * 0.72;
          const inside = Math.hypot(rx, ry) <= radius;
          setGray(data, (y * width + x) * 4, inside ? 0 : 255);
        }
      }
      break;
    }
    case "pixelate": {
      const block = Math.max(2, Math.min(128, Math.round(num(options.size, 10))));
      for (let by = 0; by < height; by += block) {
        if ((by & 255) === 0) checkCancelled(signal);
        for (let bx = 0; bx < width; bx += block) {
          let r = 0, g = 0, b = 0, count = 0;
          for (let y = by; y < Math.min(height, by + block); y++) {
            for (let x = bx; x < Math.min(width, bx + block); x++) {
              const idx = (y * width + x) * 4;
              r += data[idx]; g += data[idx + 1]; b += data[idx + 2]; count++;
            }
          }
          if (!count) continue;
          r /= count; g /= count; b /= count;
          for (let y = by; y < Math.min(height, by + block); y++) {
            for (let x = bx; x < Math.min(width, bx + block); x++) {
              const idx = (y * width + x) * 4;
              data[idx] = r; data[idx + 1] = g; data[idx + 2] = b;
            }
          }
        }
      }
      break;
    }
    case "colorize": case "cool": case "matte": case "vintage": case "faded": {
      const tint = effect === "colorize"
        ? parseColor(options.color ?? "#3366cc")
        : effect === "cool" ? { r: 120, g: 170, b: 255 }
          : effect === "matte" ? { r: 226, g: 214, b: 192 }
            : effect === "vintage" ? { r: 208, g: 170, b: 110 } : { r: 222, g: 222, b: 216 };
      const strength = effect === "colorize" ? Math.min(1, Math.max(0, amount)) : 0.25;
      for (let i = 0; i < data.length; i += 4) {
        const gray = luma(data[i], data[i + 1], data[i + 2]);
        const mixed = tint.r * 0.3 + tint.g * 0.59 + tint.b * 0.11;
        const scale = mixed === 0 ? 1 : 255 / Math.max(1, mixed);
        data[i] = data[i] * (1 - strength) + gray * (tint.r / 255) * scale * strength;
        data[i + 1] = data[i + 1] * (1 - strength) + gray * (tint.g / 255) * scale * strength;
        data[i + 2] = data[i + 2] * (1 - strength) + gray * (tint.b / 255) * scale * strength;
        if (effect === "matte" || effect === "faded") {
          data[i] = data[i] * 0.85 + 32;
          data[i + 1] = data[i + 1] * 0.85 + 32;
          data[i + 2] = data[i + 2] * 0.85 + 32;
        }
      }
      if (effect === "vintage") {
        for (let i = 0; i < data.length; i += 4) {
          const noise = (Math.random() - 0.5) * 18;
          data[i] += noise; data[i + 1] += noise; data[i + 2] += noise;
        }
      }
      break;
    }
    case "vignette": {
      const strength = Math.min(1, Math.max(0, num(options.amount, 0.6)));
      const cx = width / 2, cy = height / 2;
      const maxDist = Math.hypot(cx, cy);
      for (let y = 0; y < height; y++) {
        if ((y & 127) === 0) checkCancelled(signal);
        for (let x = 0; x < width; x++) {
          const d = Math.hypot(x - cx, y - cy) / maxDist;
          const falloff = Math.max(0, Math.min(1, (d - 0.35) / 0.65));
          const factor = 1 - strength * falloff * falloff;
          const idx = (y * width + x) * 4;
          data[idx] *= factor; data[idx + 1] *= factor; data[idx + 2] *= factor;
        }
      }
      break;
    }
    case "grain": {
      const strength = Math.min(100, Math.max(0, num(options.amount, 18)));
      const mono = options.monochrome !== false;
      for (let i = 0; i < data.length; i += 4) {
        if ((i & 16383) === 0) checkCancelled(signal);
        const base = (Math.random() - 0.5) * strength;
        data[i] += mono ? base : (Math.random() - 0.5) * strength;
        data[i + 1] += mono ? base : (Math.random() - 0.5) * strength;
        data[i + 2] += mono ? base : (Math.random() - 0.5) * strength;
      }
      break;
    }
    case "blur":
      boxBlur(data, width, height, num(options.radius, 3), signal);
      break;
    case "gamma": {
      const gamma = Math.max(0.1, Math.min(5, num(options.gamma, 1.2)));
      const exponent = 1 / gamma;
      const table = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) table[v] = 255 * (v / 255) ** exponent;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = table[data[i]]; data[i + 1] = table[data[i + 1]]; data[i + 2] = table[data[i + 2]];
      }
      break;
    }
    case "hue": {
      const shift = num(options.hue, 60);
      for (let i = 0; i < data.length; i += 4) {
        const hsl = rgbToHsl({ r: data[i], g: data[i + 1], b: data[i + 2] });
        const rgb = hslToRgb({ h: hsl.h + shift, s: hsl.s, l: hsl.l });
        data[i] = rgb.r; data[i + 1] = rgb.g; data[i + 2] = rgb.b;
      }
      break;
    }
    case "colorblind": {
      const matrix = colorblindMatrix(String(options.type ?? "deuteranopia"));
      if (!matrix) throw new Error(`Unknown colour-blindness type "${options.type}". Use protanopia, deuteranopia, tritanopia or achromatopsia.`);
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        data[i] = matrix[0][0] * r + matrix[0][1] * g + matrix[0][2] * b;
        data[i + 1] = matrix[1][0] * r + matrix[1][1] * g + matrix[1][2] * b;
        data[i + 2] = matrix[2][0] * r + matrix[2][1] * g + matrix[2][2] * b;
      }
      break;
    }
    default:
      throw new Error(`Unknown effect "${effect}".`);
  }
}

/** Apply a named effect to a canvas with cancellation and progress. */
export async function applyEffect(
  canvas: CanvasLike,
  effect: string,
  options: EffectOptions,
  signal?: AbortSignal,
  ctx?: ToolRunContext,
): Promise<void> {
  await pixelPass(
    canvas,
    (data, width, height) => applyEffectToPixels(data, width, height, effect, options, signal),
    signal,
  );
  ctx?.onProgress?.(100, `${effect} applied`);
}

export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Regions are given in normalised 0..1 coordinates. Supports fill, blur and
 * pixelate for redact and local pixelate tools. */
export async function applyRegions(
  canvas: CanvasLike,
  regions: Region[],
  mode: "fill" | "blur" | "pixelate",
  options: EffectOptions = {},
  signal?: AbortSignal,
): Promise<void> {
  checkCancelled(signal);
  if (!regions.length) throw new Error("Mark at least one region to process.");
  const ctx = get2d(canvas, true);
  for (let index = 0; index < regions.length; index++) {
    checkCancelled(signal);
    const region = regions[index];
    const x = Math.max(0, Math.min(canvas.width - 1, Math.round(region.x * canvas.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.round(region.y * canvas.height)));
    const w = Math.max(1, Math.min(canvas.width - x, Math.round(region.width * canvas.width)));
    const h = Math.max(1, Math.min(canvas.height - y, Math.round(region.height * canvas.height)));
    const image = ctx.getImageData(x, y, w, h);
    if (mode === "fill") {
      const color = parseColor(options.color ?? "#000000");
      for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = color.r; image.data[i + 1] = color.g; image.data[i + 2] = color.b;
      }
    } else if (mode === "blur") {
      boxBlur(image.data, w, h, Math.max(1, num(options.radius, 8)), signal);
    } else {
      applyEffectToPixels(image.data, w, h, "pixelate", { size: options.size ?? 14 }, signal);
    }
    ctx.putImageData(image, x, y);
  }
}
