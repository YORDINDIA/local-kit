// SVG validation, sanitisation and safe rasterisation. No top-level DOM.
// No default export.

import { checkCancelled, get2d, makeCanvas, type CanvasLike } from "./canvas";

export interface SvgReport {
  valid: boolean;
  error?: string;
  warnings: string[];
  removed: string[];
  width: number;
  height: number;
  elements: Record<string, number>;
}

const BLOCKED_TAGS = ["script", "foreignobject", "iframe", "object", "embed", "link", "meta", "style", "animate", "set", "handler"];
const EVENT_ATTR = /\bon[a-z]+\s*=\s*(?:["'][^"']*["']|[^\s>]+)/gi;
const JS_URL = /\b(?:href|src|xlink:href|filter|fill|stroke|clip-path|mask)\s*=\s*["']\s*(?:javascript|data:text\/html|vbscript):[^"']*["']?/gi;
const REMOTE_URL = /\b(?:href|src|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\/[^"']*["']?/gi;
const CSS_IMPORT = /@import\s+[^;]+;?|url\s*\(\s*["']?\s*(?:https?:)?\/\/[^)]*\)/gi;
const DOCTYPE = /<!DOCTYPE[^>]*\[[\s\S]*?\]\s*>|<!DOCTYPE[^>]*>/gi;

function blockedAttribute(match: string): string {
  const equals = match.indexOf("=");
  return equals >= 0 ? `${match.slice(0, equals + 1)}"#blocked"` : "#blocked";
}

/** Lightweight, worker-safe SVG scan. It removes active content and external
 * references before an SVG is ever drawn to canvas or shown as an image. */
export function sanitizeSvg(source: string): { svg: string; report: SvgReport } {
  const raw = String(source ?? "").trim();
  if (!raw) return { svg: "", report: { valid: false, error: "The SVG is empty.", warnings: [], removed: [], width: 0, height: 0, elements: {} } };
  if (!/<svg[\s>]/i.test(raw)) {
    return { svg: "", report: { valid: false, error: "The file has no <svg> root element.", warnings: [], removed: [], width: 0, height: 0, elements: {} } };
  }
  const removed: string[] = [];
  const warnings: string[] = [];
  let svg = raw;
  // String.match/replace with global regexes reset lastIndex; RegExp.test does
  // not, which caused later patterns to skip their first match.
  if (svg.match(DOCTYPE)) {
    removed.push("DOCTYPE declarations (entity expansion risk)");
    svg = svg.replace(DOCTYPE, "");
  }
  for (const tag of BLOCKED_TAGS) {
    const paired = new RegExp(`<\\s*${tag}\\b[^>]*>[\\s\\S]*?<\\s*/\\s*${tag}\\s*>`, "gi");
    if (svg.match(paired)) {
      removed.push(`<${tag}> elements and their content`);
      svg = svg.replace(paired, "");
    }
    const standalone = new RegExp(`<\\s*\\/?\\s*${tag}\\b[^>]*>`, "gi");
    if (svg.match(standalone)) {
      removed.push(`<${tag}> elements`);
      svg = svg.replace(standalone, "");
    }
  }
  if (svg.match(EVENT_ATTR)) {
    removed.push("inline event handlers");
    svg = svg.replace(EVENT_ATTR, "data-blocked-event=\"\"");
  }
  if (svg.match(JS_URL)) {
    removed.push("javascript: and data:text/html URLs");
    svg = svg.replace(JS_URL, blockedAttribute);
  }
  if (svg.match(REMOTE_URL)) {
    removed.push("external image/link URLs");
    svg = svg.replace(REMOTE_URL, blockedAttribute);
  }
  if (svg.match(CSS_IMPORT)) {
    removed.push("CSS @import and remote url() references");
    svg = svg.replace(CSS_IMPORT, "");
  }
  const size = svgDimensions(svg);
  if (!size.width || !size.height) warnings.push("No intrinsic width/height or usable viewBox; a 512px default is used for rasterisation.");
  if (!svg.includes("xmlns")) {
    warnings.push("No xmlns attribute; one was added for rasterisation.");
    svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const elements: Record<string, number> = {};
  for (const match of svg.matchAll(/<\s*([a-zA-Z][\w:-]*)\b/g)) {
    const tag = match[1].toLowerCase();
    elements[tag] = (elements[tag] ?? 0) + 1;
  }
  const opens = (svg.match(/<svg\b/gi) ?? []).length;
  const closes = (svg.match(/<\/svg\s*>/gi) ?? []).length;
  if (opens !== closes) {
    return {
      svg,
      report: { valid: false, error: "Malformed SVG: <svg> tags are not balanced.", warnings, removed, width: size.width, height: size.height, elements },
    };
  }
  return { svg, report: { valid: true, warnings, removed, width: size.width, height: size.height, elements } };
}

function lengthToNumber(value: string | null): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

export function svgDimensions(source: string): { width: number; height: number } {
  const svg = source.slice(0, 4096);
  const width = lengthToNumber(svg.match(/\bwidth\s*=\s*["']([\d.]+)/i)?.[1] ?? null);
  const height = lengthToNumber(svg.match(/\bheight\s*=\s*["']([\d.]+)/i)?.[1] ?? null);
  const viewBox = svg.match(/\bviewBox\s*=\s*["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/i);
  const vbWidth = viewBox ? lengthToNumber(viewBox[1]) : 0;
  const vbHeight = viewBox ? lengthToNumber(viewBox[2]) : 0;
  return { width: width || vbWidth || 0, height: height || vbHeight || 0 };
}

/** Rasterise a sanitised SVG. Uses createImageBitmap where available, with a
 * DOM <img> fallback for browsers that cannot decode SVG in an ImageBitmap. */
export async function rasterizeSvg(
  source: string,
  width?: number,
  height?: number,
  signal?: AbortSignal,
): Promise<CanvasLike> {
  checkCancelled(signal);
  const size = svgDimensions(source);
  const targetW = Math.max(1, Math.min(16384, Math.round(width ?? size.width ?? 512)));
  const targetH = Math.max(1, Math.min(16384, Math.round(height ?? size.height ?? 512)));
  const { svg, report } = sanitizeSvg(source);
  if (!report.valid) throw new Error(report.error ?? "Invalid SVG.");
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  let drawable: CanvasImageSource | undefined;
  let bitmap: ImageBitmap | null = null;
  if (typeof createImageBitmap === "function") {
    try {
      bitmap = await createImageBitmap(blob, { resizeWidth: targetW, resizeHeight: targetH });
      drawable = bitmap;
    } catch {
      bitmap = null;
    }
  }
  if (!bitmap) {
    if (typeof document === "undefined") {
      throw new Error("This browser cannot rasterise SVG in a worker: createImageBitmap rejected the SVG and <img> is unavailable.");
    }
    drawable = await new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const image = new Image();
      const onAbort = () => { image.src = ""; URL.revokeObjectURL(url); reject(new DOMException("Operation cancelled", "AbortError")); };
      signal?.addEventListener("abort", onAbort, { once: true });
      image.onload = () => { signal?.removeEventListener("abort", onAbort); URL.revokeObjectURL(url); resolve(image); };
      image.onerror = () => { signal?.removeEventListener("abort", onAbort); URL.revokeObjectURL(url); reject(new Error("The SVG could not be rendered by this browser. It may contain unsupported features.")); };
      image.src = url;
    });
  }
  checkCancelled(signal);
  if (!drawable) throw new Error("The SVG could not be decoded by this browser.");
  const canvas = makeCanvas(targetW, targetH);
  const ctx = get2d(canvas);
  ctx.drawImage(drawable, 0, 0, targetW, targetH);
  if (bitmap && typeof bitmap.close === "function") bitmap.close();
  return canvas;
}
