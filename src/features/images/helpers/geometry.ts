// Canvas geometry and composition: crop, resize, rotate, frames, mockups,
// grids and contact sheets. No DOM access at module load; no default export.

import { checkCancelled, get2d, makeCanvas, type CanvasLike, type Context2D } from "./canvas";
import { cssColor } from "./color";

export interface Rect { x: number; y: number; width: number; height: number }

export function parseAspect(value: unknown): number | null {
  const text = String(value ?? "").trim().toLowerCase();
  if (!text || text === "free" || text === "original") return null;
  if (/^\d+(\.\d+)?$/.test(text)) {
    const ratio = Number(text);
    return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
  }
  const match = text.match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const ratio = Number(match[1]) / Number(match[2]);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
}

export function fitRect(width: number, height: number, aspect: number | null): Rect {
  if (!aspect) return { x: 0, y: 0, width, height };
  let w = width, h = width / aspect;
  if (h > height) {
    h = height;
    w = height * aspect;
  }
  return { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), width: Math.round(w), height: Math.round(h) };
}

function sourceSize(source: CanvasImageSource): { width: number; height: number } {
  const bitmap = source as ImageBitmap;
  const canvas = source as CanvasLike;
  const video = source as HTMLVideoElement;
  const width = bitmap.width || canvas.width || video.videoWidth || 1;
  const height = bitmap.height || canvas.height || video.videoHeight || 1;
  return { width, height };
}

export function cropCanvas(source: CanvasImageSource, rect: Rect, targetWidth?: number, targetHeight?: number): CanvasLike {
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const canvas = makeCanvas(targetWidth ?? w, targetHeight ?? h);
  const ctx = get2d(canvas);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export type ResizeMode = "cover" | "contain" | "stretch" | "fit";

export function resizeCanvas(
  source: CanvasImageSource, width: number, height: number,
  mode: ResizeMode = "cover", background = "#ffffff", signal?: AbortSignal,
): CanvasLike {
  checkCancelled(signal);
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const canvas = makeCanvas(w, h);
  const ctx = get2d(canvas);
  const src = sourceSize(source);
  ctx.fillStyle = cssColor(background);
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mode === "stretch") {
    ctx.drawImage(source, 0, 0, w, h);
  } else if (mode === "contain" || mode === "fit") {
    const scale = Math.min(w / src.width, h / src.height);
    const dw = src.width * scale, dh = src.height * scale;
    ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    const scale = Math.max(w / src.width, h / src.height);
    const dw = src.width * scale, dh = src.height * scale;
    ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  return canvas;
}

export interface TransformOptions {
  degrees?: number;
  flipH?: boolean;
  flipV?: boolean;
  background?: string;
  cropToBounds?: boolean;
}

export function transformCanvas(source: CanvasImageSource, options: TransformOptions = {}, signal?: AbortSignal): CanvasLike {
  checkCancelled(signal);
  const src = sourceSize(source);
  const degrees = ((Number(options.degrees) || 0) % 360 + 360) % 360;
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians)), sin = Math.abs(Math.sin(radians));
  const targetW = options.cropToBounds === false
    ? Math.ceil(src.width * cos + src.height * sin)
    : Math.round(degrees % 180 === 0 ? src.width : src.height);
  const targetH = options.cropToBounds === false
    ? Math.ceil(src.width * sin + src.height * cos)
    : Math.round(degrees % 180 === 0 ? src.height : src.width);
  const canvas = makeCanvas(targetW, targetH);
  const ctx = get2d(canvas);
  ctx.fillStyle = cssColor(options.background ?? "#ffffff");
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate(radians);
  ctx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);
  ctx.drawImage(source, -src.width / 2, -src.height / 2, src.width, src.height);
  ctx.restore();
  return canvas;
}

export interface FrameOptions {
  padding?: number;
  border?: number;
  borderColor?: string;
  background?: string;
  radius?: number;
  shadowBlur?: number;
  shadowColor?: string;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
}

export function frameCanvas(source: CanvasImageSource, options: FrameOptions = {}): CanvasLike {
  const src = sourceSize(source);
  const padding = Math.max(0, Math.round(options.padding ?? 24));
  const border = Math.max(0, Math.round(options.border ?? 0));
  const shadow = Math.max(0, Math.round(options.shadowBlur ?? 0));
  const ox = Math.round(options.shadowOffsetX ?? 0);
  const oy = Math.round(options.shadowOffsetY ?? 0);
  const outer = padding + border + shadow + Math.abs(ox);
  const canvas = makeCanvas(src.width + outer * 2, src.height + outer * 2 + Math.abs(oy));
  const ctx = get2d(canvas);
  ctx.fillStyle = cssColor(options.background ?? "#f3f0e8");
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const x = outer, y = outer + Math.max(0, oy);
  const w = src.width + (padding + border) * 2;
  const h = src.height + (padding + border) * 2;
  const radius = Math.max(0, Math.min(Math.min(w, h) / 2, options.radius ?? 0));
  ctx.save();
  if (shadow) {
    ctx.shadowColor = options.shadowColor ?? "rgba(20,24,32,0.28)";
    ctx.shadowBlur = shadow;
    ctx.shadowOffsetX = ox;
    ctx.shadowOffsetY = oy;
  }
  roundedPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = cssColor(options.borderColor ?? "#1b2430");
  ctx.fill();
  ctx.restore();
  roundedPath(ctx, x + border, y + border, w - border * 2, h - border * 2, Math.max(0, radius - border));
  ctx.save();
  ctx.clip();
  ctx.drawImage(source, x + border + padding, y + border + padding, src.width, src.height);
  ctx.restore();
  return canvas;
}

function roundedPath(ctx: Context2D, x: number, y: number, w: number, h: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function roundedCorners(source: CanvasImageSource, radius: number): CanvasLike {
  const src = sourceSize(source);
  const canvas = makeCanvas(src.width, src.height);
  const ctx = get2d(canvas);
  roundedPath(ctx, 0, 0, src.width, src.height, radius);
  ctx.clip();
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function circleCrop(source: CanvasImageSource): CanvasLike {
  const src = sourceSize(source);
  const size = Math.min(src.width, src.height);
  const x = (src.width - size) / 2, y = (src.height - size) / 2;
  const canvas = makeCanvas(size, size);
  const ctx = get2d(canvas);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(source, x, y, size, size, 0, 0, size, size);
  return canvas;
}

export type Layout = "horizontal" | "vertical" | "grid";

export interface CombineOptions {
  layout?: Layout;
  gap?: number;
  background?: string;
  columns?: number;
  padding?: number;
  captions?: string[];
  fontSize?: number;
  textColor?: string;
  maxCell?: number;
}

export function combineCanvas(images: CanvasLike[], options: CombineOptions = {}): CanvasLike {
  if (!images.length) throw new Error("Add at least two images to combine.");
  const gap = Math.max(0, Math.round(options.gap ?? 12));
  const padding = Math.max(0, Math.round(options.padding ?? gap));
  const columns = Math.max(1, Math.round(options.columns ?? (options.layout === "horizontal" ? images.length : 1)));
  const layout = options.layout ?? "grid";
  const maxCell = Math.max(0, options.maxCell ?? 0);
  const captionHeight = options.captions?.length ? Math.round(options.fontSize ?? 18) + 10 : 0;
  const cells = images.map((image) => {
    const ratio = maxCell > 0 ? Math.min(1, maxCell / Math.max(image.width, image.height)) : 1;
    return { width: Math.max(1, Math.round(image.width * ratio)), height: Math.max(1, Math.round(image.height * ratio)) };
  });
  let width: number, height: number, rows: number;
  if (layout === "horizontal") {
    rows = 1;
    width = cells.reduce((sum, cell) => sum + cell.width, 0) + gap * (images.length - 1) + padding * 2;
    height = Math.max(...cells.map((cell) => cell.height)) + captionHeight + padding * 2;
  } else if (layout === "vertical") {
    rows = images.length;
    width = Math.max(...cells.map((cell) => cell.width)) + padding * 2;
    height = cells.reduce((sum, cell) => sum + cell.height + captionHeight, 0) + gap * (images.length - 1) + padding * 2;
  } else {
    rows = Math.ceil(images.length / columns);
    const colWidths = Array.from({ length: columns }, (_, col) =>
      Math.max(...cells.filter((_, i) => i % columns === col).map((c) => c.width), 0));
    const rowHeights = Array.from({ length: rows }, (_, row) =>
      Math.max(...cells.slice(row * columns, row * columns + columns).map((c) => c.height), 0) + captionHeight);
    width = colWidths.reduce((a, b) => a + b, 0) + gap * (columns - 1) + padding * 2;
    height = rowHeights.reduce((a, b) => a + b, 0) + gap * (rows - 1) + padding * 2;
  }
  const canvas = makeCanvas(width, height);
  const ctx = get2d(canvas);
  ctx.fillStyle = cssColor(options.background ?? "#f7f4ed");
  ctx.fillRect(0, 0, width, height);
  images.forEach((image, index) => {
    let x: number, y: number;
    if (layout === "horizontal") {
      x = padding + cells.slice(0, index).reduce((sum, cell) => sum + cell.width + gap, 0);
      y = padding;
    } else if (layout === "vertical") {
      x = padding;
      y = padding + cells.slice(0, index).reduce((sum, cell) => sum + cell.height + captionHeight + gap, 0);
    } else {
      const col = index % columns, row = Math.floor(index / columns);
      x = padding + cells.slice(row * columns, row * columns + col).reduce((sum, cell) => sum + cell.width + gap, 0);
      y = padding + Array.from({ length: row }, (_, r) =>
        Math.max(...cells.slice(r * columns, r * columns + columns).map((c) => c.height), 0) + captionHeight + gap)
        .reduce((a, b) => a + b, 0);
    }
    ctx.drawImage(image, x, y, cells[index].width, cells[index].height);
    if (options.captions?.[index]) {
      ctx.fillStyle = cssColor(options.textColor ?? "#202733");
      ctx.font = `${Math.round(options.fontSize ?? 18)}px sans-serif`;
      ctx.textBaseline = "top";
      ctx.fillText(options.captions[index], x, y + cells[index].height + 4, cells[index].width);
    }
  });
  return canvas;
}

export function splitCanvas(source: CanvasImageSource, rows: number, columns: number, signal?: AbortSignal): CanvasLike[] {
  checkCancelled(signal);
  const r = Math.max(1, Math.min(100, Math.round(rows)));
  const c = Math.max(1, Math.min(100, Math.round(columns)));
  const src = sourceSize(source);
  const tileW = Math.floor(src.width / c), tileH = Math.floor(src.height / r);
  if (tileW < 1 || tileH < 1) throw new Error("The image is too small for that grid.");
  const tiles: CanvasLike[] = [];
  for (let row = 0; row < r; row++) {
    for (let col = 0; col < c; col++) {
      checkCancelled(signal);
      tiles.push(cropCanvas(source, { x: col * tileW, y: row * tileH, width: tileW, height: tileH }));
    }
  }
  return tiles;
}

export type MockupKind = "browser" | "macos" | "windows" | "phone" | "laptop" | "screenshot-studio";

export interface MockupOptions {
  background?: string;
  padding?: number;
  radius?: number;
  chromeHeight?: number;
  chromeColor?: string;
}

/** Draw a screenshot inside a device or browser frame. Pure canvas drawing. */
export function mockupCanvas(source: CanvasImageSource, kind: MockupKind, options: MockupOptions = {}): CanvasLike {
  const src = sourceSize(source);
  const pad = Math.max(8, Math.round(options.padding ?? 40));
  const chrome = Math.max(18, Math.round(options.chromeHeight ?? (kind === "phone" ? 54 : 44)));
  let outerW: number, outerH: number;
  if (kind === "phone") {
    outerW = src.width + pad * 2;
    outerH = src.height + chrome * 2 + pad * 2;
  } else if (kind === "laptop") {
    outerW = src.width + pad * 2 + 40;
    outerH = src.height + chrome + pad * 2 + Math.round(src.width * 0.09);
  } else {
    outerW = src.width + pad * 2;
    outerH = src.height + chrome + pad * 2;
  }
  const canvas = makeCanvas(outerW, outerH);
  const ctx = get2d(canvas);
  const background = cssColor(options.background ?? "#e8e4da");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, outerW, outerH);
  const frameColor = cssColor(options.chromeColor ?? "#202633");
  const screenX = pad, screenY = pad + chrome;

  if (kind === "laptop") {
    const lidW = src.width + 24, lidH = src.height + chrome + 18;
    roundedPath(ctx, pad - 12, pad - 12, lidW, lidH, 14);
    ctx.fillStyle = "#1d222c";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(screenX, screenY, src.width, src.height);
    ctx.drawImage(source, screenX, screenY, src.width, src.height);
    const baseY = pad - 12 + lidH;
    ctx.fillStyle = "#c8cbd0";
    ctx.beginPath();
    ctx.moveTo(pad - 40, baseY);
    ctx.lineTo(pad + lidW + 40, baseY);
    ctx.lineTo(pad + lidW + 64, baseY + Math.round(src.width * 0.075));
    ctx.lineTo(pad - 64, baseY + Math.round(src.width * 0.075));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#9aa1ab";
    ctx.fillRect(pad + lidW / 2 - 40, baseY + 4, 80, 8);
    return canvas;
  }

  roundedPath(ctx, pad, pad, src.width + (kind === "phone" ? 24 : 0), src.height + chrome + (kind === "phone" ? 24 : 0), Math.round(options.radius ?? (kind === "phone" ? 36 : 12)));
  ctx.fillStyle = frameColor;
  ctx.fill();
  const innerX = screenX + (kind === "phone" ? 12 : 0);

  if (kind === "browser" || kind === "screenshot-studio") {
    ctx.fillStyle = "#eef0f3";
    ctx.fillRect(pad, pad, src.width, chrome);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
      ctx.beginPath();
      ctx.arc(pad + 18 + i * 20, pad + chrome / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
    roundedPath(ctx, pad + 78, pad + chrome / 2 - 10, Math.max(60, src.width - 100), 20, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.fillStyle = "#8a929c";
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("localhost", pad + 88, pad + chrome / 2);
  } else if (kind === "macos") {
    ctx.fillStyle = "#32363d";
    ctx.fillRect(pad, pad, src.width, chrome);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
      ctx.beginPath();
      ctx.arc(pad + 20 + i * 22, pad + chrome / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.fillStyle = "#b9bec7";
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("Screenshot", pad + src.width / 2 - 30, pad + chrome / 2);
  } else if (kind === "windows") {
    ctx.fillStyle = "#f6f7f9";
    ctx.fillRect(pad, pad, src.width, chrome);
    ctx.fillStyle = "#2b3138";
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("Screenshot", pad + 14, pad + chrome / 2);
    ["─", "□", "×"].forEach((symbol, i) => {
      ctx.fillText(symbol, pad + src.width - 76 + i * 26, pad + chrome / 2);
    });
  } else if (kind === "phone") {
    ctx.beginPath();
    ctx.ellipse(innerX + (src.width + 24) / 2, pad + 26, Math.min(70, src.width / 5), 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0d10";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(innerX + (src.width + 24) / 2, screenY + src.height + 18, 12, 0, Math.PI * 2);
    ctx.strokeStyle = "#7d838d";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.save();
  roundedPath(ctx, innerX, screenY, src.width, src.height, kind === "phone" ? 8 : 2);
  ctx.clip();
  ctx.drawImage(source, innerX, screenY, src.width, src.height);
  ctx.restore();
  return canvas;
}

export function stitchCanvas(images: CanvasLike[], direction: "vertical" | "horizontal", overlap = 0, background = "#ffffff"): CanvasLike {
  if (!images.length) throw new Error("Add at least one screenshot to stitch.");
  const offset = Math.max(0, Math.min(0.95, overlap));
  if (direction === "vertical") {
    const width = Math.max(...images.map((image) => image.width));
    const height = images.reduce((sum, image, i) =>
      sum + (i === 0 ? image.height : Math.round(image.height * (1 - offset))), 0);
    const canvas = makeCanvas(width, height);
    const ctx = get2d(canvas);
    ctx.fillStyle = cssColor(background);
    ctx.fillRect(0, 0, width, height);
    let y = 0;
    images.forEach((image, i) => {
      ctx.drawImage(image, Math.round((width - image.width) / 2), y);
      y += i === 0 ? image.height : Math.round(image.height * (1 - offset));
    });
    return canvas;
  }
  const height = Math.max(...images.map((image) => image.height));
  const width = images.reduce((sum, image, i) =>
    sum + (i === 0 ? image.width : Math.round(image.width * (1 - offset))), 0);
  const canvas = makeCanvas(width, height);
  const ctx = get2d(canvas);
  ctx.fillStyle = cssColor(background);
  ctx.fillRect(0, 0, width, height);
  let x = 0;
  images.forEach((image, i) => {
    ctx.drawImage(image, x, Math.round((height - image.height) / 2));
    x += i === 0 ? image.width : Math.round(image.width * (1 - offset));
  });
  return canvas;
}
