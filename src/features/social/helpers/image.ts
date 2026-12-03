// Canvas-based social image presets. No DOM access at module load.
import type { Options } from "../../utilities/helpers/core";
import { num, str } from "../../utilities/helpers/core";
import type { ToolRunContext } from "../../../core/types";
import { check, progress } from "../../utilities/helpers/core";

export interface Preset {
  id: string;
  label: string;
  width: number;
  height: number;
  safe?: { top: number; right: number; bottom: number; left: number };
  hint?: string;
}

export const PRESETS: Record<string, Preset> = {
  "instagram-post-image": { id: "instagram-post-image", label: "Instagram post", width: 1080, height: 1080 },
  "instagram-story-image": { id: "instagram-story-image", label: "Instagram story", width: 1080, height: 1920, safe: { top: 250, right: 40, bottom: 340, left: 40 }, hint: "Keep text inside the central safe area." },
  "x-post-image": { id: "x-post-image", label: "X / Twitter post", width: 1600, height: 900 },
  "x-header-image": { id: "x-header-image", label: "X / Twitter header", width: 1500, height: 500, safe: { top: 0, right: 0, bottom: 0, left: 170 }, hint: "Avatar overlaps the lower-left region." },
  "linkedin-post-image": { id: "linkedin-post-image", label: "LinkedIn post", width: 1200, height: 627 },
  "linkedin-banner-image": { id: "linkedin-banner-image", label: "LinkedIn banner", width: 1584, height: 396, safe: { top: 20, right: 60, bottom: 20, left: 200 }, hint: "Your profile picture covers the lower-left area." },
  "youtube-thumbnail-image": { id: "youtube-thumbnail-image", label: "YouTube thumbnail", width: 1280, height: 720, hint: "Use fewer than 7 words for readability on mobile." },
  "youtube-banner-image": { id: "youtube-banner-image", label: "YouTube banner", width: 2560, height: 1440, safe: { top: 289, right: 507, bottom: 289, left: 507 }, hint: "Central 1546×423 area is safe on all devices." },
  "og-image-maker": { id: "og-image-maker", label: "Open Graph image", width: 1200, height: 630 },
  "profile-picture-maker": { id: "profile-picture-maker", label: "Profile picture", width: 800, height: 800 },
  "social-image-maker": { id: "social-image-maker", label: "Custom social image", width: 1200, height: 630 },
  "social-image-resizer": { id: "social-image-resizer", label: "Resized social image", width: 1080, height: 1080 },
};

function fitCover(g: CanvasRenderingContext2D, image: CanvasImageSource, iw: number, ih: number, w: number, h: number): void {
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  g.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function wrapLines(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/u)) {
    let current = "";
    for (const word of paragraph.split(/\s+/u)) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && g.measureText(candidate).width > maxWidth) { lines.push(current); current = word; }
      else current = candidate;
    }
    if (current) lines.push(current);
  }
  return lines;
}

export interface RenderOptions {
  preset: Preset;
  o: Options;
  file?: File;
  ctx?: ToolRunContext;
}

export async function renderSocialImage({ preset, o, file, ctx }: RenderOptions): Promise<{ blob: Blob; width: number; height: number }> {
  check(ctx?.signal);
  const width = Math.max(64, Math.min(4096, num(o, "width", preset.width)));
  const height = Math.max(64, Math.min(4096, num(o, "height", preset.height)));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas 2D is not available.");
  const background = str(o, "background", "#111827");
  g.fillStyle = background;
  g.fillRect(0, 0, width, height);

  if (file) {
    const bitmap = await createImageBitmap(file);
    try {
      fitCover(g, bitmap, bitmap.width, bitmap.height, width, height);
    } finally {
      bitmap.close();
    }
  }
  progress(ctx ?? { signal: new AbortController().signal }, 0.6, "Drawing image");

  const overlay = num(o, "overlay", 0);
  if (overlay > 0) {
    g.fillStyle = `rgba(0,0,0,${Math.max(0, Math.min(1, overlay))})`;
    g.fillRect(0, 0, width, height);
  }
  const safe = preset.safe;
  const textLeft = safe ? safe.left : Math.round(width * 0.07);
  const textRight = safe ? safe.right : Math.round(width * 0.07);
  const maxWidth = width - textLeft - textRight;
  const headline = str(o, "headline", "");
  const subline = str(o, "subline", "");
  const align = str(o, "align", "left") as CanvasTextAlign;
  const anchor = align === "center" ? width / 2 : align === "right" ? width - textRight : textLeft;
  g.textAlign = align;
  g.fillStyle = str(o, "color", "#ffffff");
  const headlineSize = Math.round(num(o, "headlineSize", Math.min(width / 10, 96)));
  g.font = `700 ${headlineSize}px system-ui, sans-serif`;
  const top = safe?.top ?? Math.round(height * 0.35);
  let y = top;
  for (const line of wrapLines(g, headline, maxWidth).slice(0, 6)) {
    g.fillText(line, anchor, y);
    y += headlineSize * 1.15;
  }
  if (subline) {
    const subSize = Math.round(num(o, "sublineSize", Math.max(18, headlineSize * 0.38)));
    g.font = `500 ${subSize}px system-ui, sans-serif`;
    g.fillStyle = str(o, "sublineColor", "#d1d5db");
    for (const line of wrapLines(g, subline, maxWidth).slice(0, 4)) {
      g.fillText(line, anchor, y);
      y += subSize * 1.35;
    }
  }

  if (preset.id === "profile-picture-maker" && Boolean(o.circle ?? true)) {
    const mask = document.createElement("canvas");
    mask.width = width;
    mask.height = height;
    const mg = mask.getContext("2d");
    if (mg) {
      mg.fillStyle = "#000";
      mg.beginPath();
      mg.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
      mg.fill();
      mg.globalCompositeOperation = "source-in";
      mg.drawImage(canvas, 0, 0);
      const cut = document.createElement("canvas");
      cut.width = width;
      cut.height = height;
      const cg = cut.getContext("2d");
      if (cg) {
        cg.fillStyle = str(o, "background", "#111827");
        cg.fillRect(0, 0, width, height);
        cg.drawImage(mask, 0, 0);
      }
      return { blob: await toPng(cut), width, height };
    }
  }
  progress(ctx ?? { signal: new AbortController().signal }, 1, "Rendered");
  return { blob: await toPng(canvas), width, height };
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas could not be exported."))), "image/png");
  });
}
