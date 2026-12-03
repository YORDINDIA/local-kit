// Meme captions, text overlays and watermarks. Pure canvas drawing, no DOM at
// module load. No default export.

import { get2d, parseNumber, type CanvasLike } from "./canvas";
import { cssColor } from "./color";

export type TextPosition = "top" | "bottom" | "center" | "custom";

export interface TextOverlayOptions {
  text?: string;
  position?: TextPosition;
  x?: number;
  y?: number;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  strokeColor?: string;
  strokeWidth?: number;
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  align?: "left" | "center" | "right";
  background?: string;
  backgroundOpacity?: number;
  padding?: number;
  rotation?: number;
  opacity?: number;
  maxWidth?: number;
  lineHeight?: number;
  shadow?: boolean;
}

function fontSizePx(value: number | undefined, canvas: CanvasLike): number {
  const raw = parseNumber(value, 48, 1, 2000);
  return raw <= 1 ? Math.max(8, raw * canvas.height) : raw;
}

export function wrapLines(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) line = candidate;
    else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

export function drawTextOverlay(canvas: CanvasLike, options: TextOverlayOptions = {}): void {
  const text = String(options.text ?? "").trim();
  if (!text) throw new Error("Enter text to draw on the image.");
  const ctx = get2d(canvas);
  const content = options.uppercase === false ? text : text.toUpperCase();
  const size = fontSizePx(options.fontSize, canvas);
  const weight = options.bold === false ? "400" : "800";
  const style = options.italic ? "italic " : "";
  const family = String(options.fontFamily || "Impact, Arial Black, sans-serif");
  ctx.font = `${style}${weight} ${size}px ${family}`;
  ctx.textBaseline = "top";
  ctx.textAlign = options.align ?? "center";
  const maxWidth = Math.max(20, options.maxWidth ?? canvas.width * 0.9);
  const lines = wrapLines(ctx, content, maxWidth);
  const lineHeight = Math.max(size * 1.05, options.lineHeight ? size * options.lineHeight : size * 1.1);
  const totalHeight = lines.length * lineHeight;
  const position = options.position ?? "bottom";
  let x = parseNumber(options.x, canvas.width / 2, -canvas.width, canvas.width * 2);
  let y = parseNumber(options.y, canvas.height / 2, -canvas.height, canvas.height * 2);
  if (position === "top") y = size * 0.5;
  if (position === "center") y = (canvas.height - totalHeight) / 2;
  if (position === "bottom") y = canvas.height - totalHeight - size * 0.5;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, options.opacity ?? 1));
  if (options.rotation) {
    ctx.translate(x, y + totalHeight / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    ctx.translate(-x, -(y + totalHeight / 2));
  }
  const padding = parseNumber(options.padding, Math.round(size * 0.3), 0, 200);
  if (options.background) {
    const width = Math.min(canvas.width, maxWidth + padding * 2);
    const barX = ctx.textAlign === "left" ? x - padding : ctx.textAlign === "right" ? x - width + padding : x - width / 2;
    ctx.globalAlpha = Math.min(1, Math.max(0, options.backgroundOpacity ?? 0.75));
    ctx.fillStyle = cssColor(options.background);
    ctx.fillRect(barX, y - padding * 0.4, width, totalHeight + padding * 0.8);
    ctx.globalAlpha = Math.min(1, Math.max(0, options.opacity ?? 1));
  }
  if (options.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = size * 0.15;
    ctx.shadowOffsetY = size * 0.06;
  }
  ctx.fillStyle = cssColor(options.color ?? "#ffffff");
  const stroke = parseNumber(options.strokeWidth, size * 0.08, 0, size);
  if (stroke > 0) {
    ctx.strokeStyle = cssColor(options.strokeColor ?? "#111111");
    ctx.lineWidth = stroke * 2;
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
  }
  lines.forEach((line, index) => {
    const lineY = y + index * lineHeight;
    if (stroke > 0) ctx.strokeText(line, x, lineY, maxWidth);
    ctx.fillText(line, x, lineY, maxWidth);
  });
  ctx.restore();
}

export function drawMeme(
  canvas: CanvasLike,
  top: string,
  bottom: string,
  options: TextOverlayOptions = {},
): void {
  const size = fontSizePx(options.fontSize ?? Math.max(28, canvas.height * 0.08), canvas);
  if (top.trim()) {
    drawTextOverlay(canvas, { ...options, text: top, position: "top", fontSize: size, y: undefined });
  }
  if (bottom.trim()) {
    drawTextOverlay(canvas, { ...options, text: bottom, position: "bottom", fontSize: size, y: undefined });
  }
}

export function drawWatermark(
  canvas: CanvasLike,
  text: string,
  options: TextOverlayOptions & { tile?: boolean; spacing?: number } = {},
): void {
  if (!text.trim()) throw new Error("Enter watermark text.");
  const ctx = get2d(canvas);
  const size = fontSizePx(options.fontSize ?? Math.max(20, canvas.width * 0.05), canvas);
  ctx.save();
  ctx.font = `${options.bold === false ? "400" : "700"} ${size}px ${options.fontFamily ?? "Arial, sans-serif"}`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = cssColor(options.color ?? "#ffffff");
  ctx.strokeStyle = cssColor(options.strokeColor ?? "#111111");
  ctx.lineWidth = Math.max(0, options.strokeWidth ?? size * 0.04);
  ctx.globalAlpha = Math.min(1, Math.max(0, options.opacity ?? 0.35));
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(((options.rotation ?? -30) * Math.PI) / 180);
  ctx.translate(-canvas.width / 2, -canvas.height / 2);
  if (options.tile === false) {
    const x = parseNumber(options.x, canvas.width / 2, 0, canvas.width);
    const y = parseNumber(options.y, canvas.height / 2, 0, canvas.height);
    ctx.textAlign = "center";
    if (ctx.lineWidth) ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  } else {
    const spacing = Math.max(size * 1.4, parseNumber(options.spacing, size * 2, 10, 2000));
    ctx.textAlign = "center";
    const diagonal = Math.hypot(canvas.width, canvas.height);
    for (let y = -diagonal / 2; y < diagonal / 2; y += spacing) {
      for (let x = -diagonal / 2; x < diagonal / 2; x += spacing) {
        if (ctx.lineWidth) ctx.strokeText(text, x, y);
        ctx.fillText(text, x, y);
      }
    }
  }
  ctx.restore();
}
