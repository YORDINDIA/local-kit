// Canvas rendering for generated backgrounds, gradients, mesh and noise.
// No top-level DOM access and no default export.

import { checkCancelled, get2d, parseNumber, type CanvasLike } from "../../images/helpers/canvas";
import { hslToRgb, type RGB } from "../../images/helpers/color";

function seeded(seed: number): () => number {
  let state = Math.abs(Math.round(seed) || 1) % 2147483647;
  return () => { state = (state * 16807) % 2147483647; return (state - 1) / 2147483646; };
}

function colors(options: Record<string, unknown>): string[] {
  const raw = options.colors;
  const list = Array.isArray(raw) ? raw.map(String) : String(raw ?? "#ff8a5b, #3b82f6, #111827").split(/[,;]+/);
  const result = list.map((value) => value.trim()).filter(Boolean);
  return result.length >= 2 ? result : ["#ff8a5b", "#3b82f6"];
}

function rgb(value: string): RGB {
  const hex = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
  }
  return { r: 90, g: 120, b: 170 };
}

export function renderBackground(canvas: CanvasLike, mode: string, options: Record<string, unknown>, signal?: AbortSignal): void {
  checkCancelled(signal);
  const ctx = get2d(canvas);
  const { width, height } = canvas;
  const palette = colors(options);
  const angle = (parseNumber(options.angle, 135, 0, 360) * Math.PI) / 180;
  if (mode === "gradient-generator" || mode === "linear" || mode === "wallpaper") {
    const x = width / 2 - (Math.cos(angle) * width) / 2;
    const y = height / 2 - (Math.sin(angle) * height) / 2;
    const gradient = ctx.createLinearGradient(x, y, width - x, height - y);
    palette.forEach((color, index) => gradient.addColorStop(index / (palette.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    if (mode === "wallpaper" && options.noise !== false) addNoise(canvas, 8, 1, signal);
    return;
  }
  if (mode === "mesh-gradient-generator" || mode === "mesh") {
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, width, height);
    const random = seeded(palette.join("").length + Math.round(parseNumber(options.seed, 1, 0, 9999)));
    ctx.globalCompositeOperation = "screen";
    const layers = Math.max(2, Math.min(16, Math.round(parseNumber(options.layers, 5, 2, 16))));
    for (let index = 0; index < layers; index++) {
      if ((index & 7) === 0) checkCancelled(signal);
      const cx = random() * width, cy = random() * height;
      const radius = Math.max(width, height) * (0.3 + random() * 0.5);
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      const color = palette[index % palette.length];
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = "source-over";
    return;
  }
  if (mode === "noise-texture-generator" || mode === "noise") {
    addNoise(canvas, parseNumber(options.intensity, 60, 0, 255), parseNumber(options.scale, 1, 1, 20), signal, options.monochrome !== false);
    return;
  }
  if (mode === "pattern-generator" || mode === "pattern") {
    drawPattern(canvas, String(options.pattern ?? "dots"), palette, parseNumber(options.size, 48, 4, 500), signal);
    return;
  }
  throw new Error(`Unknown background mode "${mode}".`);
}

export function addNoise(canvas: CanvasLike, intensity: number, scale = 1, signal?: AbortSignal, monochrome = true): void {
  const ctx = get2d(canvas, true);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const random = seeded(12345);
  const strength = Math.max(0, Math.min(255, intensity));
  for (let y = 0; y < canvas.height; y += scale) {
    if ((y & 127) === 0) checkCancelled(signal);
    for (let x = 0; x < canvas.width; x += scale) {
      const base = (random() - 0.5) * strength;
      for (let dy = 0; dy < scale && y + dy < canvas.height; dy++) {
        for (let dx = 0; dx < scale && x + dx < canvas.width; dx++) {
          const index = ((y + dy) * canvas.width + x + dx) * 4;
          const r = monochrome ? base : (random() - 0.5) * strength;
          const g = monochrome ? base : (random() - 0.5) * strength;
          const b = monochrome ? base : (random() - 0.5) * strength;
          image.data[index] += r;
          image.data[index + 1] += g;
          image.data[index + 2] += b;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function drawPattern(canvas: CanvasLike, type: string, palette: string[], size: number, signal?: AbortSignal): void {
  const ctx = get2d(canvas);
  const [a, b = "#ffffff"] = palette;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = b;
  ctx.strokeStyle = b;
  const s = Math.max(4, size);
  if (type === "dots") {
    for (let y = s / 2; y < canvas.height; y += s) {
      if ((y & 127) === 0) checkCancelled(signal);
      for (let x = s / 2; x < canvas.width; x += s) {
        ctx.beginPath(); ctx.arc(x, y, s * 0.22, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (type === "grid") {
    ctx.lineWidth = Math.max(1, s / 24);
    for (let y = 0; y < canvas.height; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
    for (let x = 0; x < canvas.width; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  } else if (type === "stripes") {
    for (let x = -canvas.height; x < canvas.width; x += s) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + canvas.height, canvas.height);
      ctx.lineWidth = s / 2; ctx.stroke();
    }
  } else if (type === "checks") {
    for (let y = 0; y < canvas.height; y += s) {
      if ((y & 127) === 0) checkCancelled(signal);
      for (let x = 0; x < canvas.width; x += s) {
        if (((x / s) | 0) % 2 === ((y / s) | 0) % 2) ctx.fillRect(x, y, s, s);
      }
    }
  } else {
    throw new Error(`Unknown pattern "${type}". Choose dots, grid, stripes or checks.`);
  }
}

/** Simple token colouring for code screenshots. */
export function highlightCode(source: string): Array<{ text: string; color: string }> {
  const tokens: Array<{ text: string; color: string }> = [];
  const pattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`[^`]*`|"[^"\n]*"|'[^'\n]*'|\b(?:const|let|var|function|return|if|else|for|while|class|new|import|export|from|async|await|type|interface|def|public|private)\b|\b\d+(?:\.\d+)?\b)/g;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ text: source.slice(last, index), color: "#d7dee8" });
    const value = match[0];
    const color = value.startsWith("//") || value.startsWith("/*") ? "#7d8b9c"
      : /^["'`]/.test(value) ? "#a5d6a7"
        : /^\d/.test(value) ? "#ffb86c"
          : "#7dc4e8";
    tokens.push({ text: value, color });
    last = index + value.length;
  }
  if (last < source.length) tokens.push({ text: source.slice(last), color: "#d7dee8" });
  if (!tokens.length) tokens.push({ text: source, color: "#d7dee8" });
  return tokens;
}

export function hslColor(h: number, s: number, l: number): string {
  const rgb = hslToRgb({ h, s, l });
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}
