// Shared page-stamping primitives for PDF tools. No DOM access at module load.

import { PDFDocument, PDFPage, rgb, StandardFonts, PDFFont, degrees } from "@cantoo/pdf-lib";
import type { ToolRunContext } from "../../../core/types";
import { assertAlive, boolOpt, numberOpt, report, stringOpt } from "./pdf";

export type StampPosition = "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right";

export function parseColor(value: unknown, fallback: [number, number, number] = [0.5, 0.5, 0.5]): [number, number, number] {
  if (typeof value !== "string") return fallback;
  const hex = value.replace("#", "");
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  }
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return [0, 1, 2].map((i) => parseInt(hex[i] + hex[i], 16) / 255) as [number, number, number];
  }
  return fallback;
}

export async function getFont(doc: PDFDocument, bold = false): Promise<PDFFont> {
  return doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
}

/** Replace characters that the standard 14 fonts cannot represent. */
export function asciiSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\n\r\t]/g, "?");
}

export function positionFor(
  page: PDFPage,
  position: StampPosition,
  width: number,
  height: number,
  margin: number,
): { x: number; y: number } {
  const { width: pw, height: ph } = page.getSize();
  switch (position) {
    case "top-left": return { x: margin, y: ph - margin - height };
    case "top-right": return { x: pw - margin - width, y: ph - margin - height };
    case "bottom-left": return { x: margin, y: margin };
    case "bottom-right": return { x: pw - margin - width, y: margin };
    case "center":
    default: return { x: (pw - width) / 2, y: (ph - height) / 2 };
  }
}

export function textWidth(font: PDFFont, text: string, size: number): number {
  return font.widthOfTextAtSize(text, size);
}

export async function drawWatermark(doc: PDFDocument, o: Record<string, unknown>, ctx: ToolRunContext): Promise<void> {
  const text = asciiSafe(stringOpt(o, "text", "WATERMARK"));
  const fontSize = numberOpt(o, "fontSize", 48);
  const opacity = Math.min(1, Math.max(0.02, numberOpt(o, "opacity", 0.2)));
  const angle = (numberOpt(o, "angle", 45) * Math.PI) / 180;
  const [r, g, b] = parseColor(o.color, [0.5, 0.5, 0.5]);
  const font = await getFont(doc, true);
  const pages = doc.getPages();
  for (let i = 0; i < pages.length; i++) {
    assertAlive(ctx);
    const page = pages[i];
    const { width, height } = page.getSize();
    const w = textWidth(font, text, fontSize);
    page.drawText(text, {
      x: (width - w) / 2,
      y: height / 2,
      font,
      size: fontSize,
      color: rgb(r, g, b),
      opacity,
      rotate: degrees(angle),
    });
    report(ctx, ((i + 1) / pages.length) * 100, `Page ${i + 1}`);
  }
}

export async function drawPageNumbers(doc: PDFDocument, o: Record<string, unknown>, ctx: ToolRunContext): Promise<void> {
  const font = await getFont(doc);
  const pages = doc.getPages();
  const position = (stringOpt(o, "position", "bottom-center") || "bottom-center") as StampPosition | "bottom-center" | "top-center";
  const start = numberOpt(o, "start", 1);
  const format = stringOpt(o, "format", "1");
  const margin = numberOpt(o, "margin", 30);
  const size = numberOpt(o, "fontSize", 11);
  const [r, g, b] = parseColor(o.color, [0, 0, 0]);
  for (let i = 0; i < pages.length; i++) {
    assertAlive(ctx);
    const page = pages[i];
    const num = start + i;
    const label = format === "Page 1 of N"
      ? `Page ${num} of ${pages.length}`
      : format === "- 1 -"
        ? `- ${num} -`
        : String(num);
    const w = textWidth(font, label, size);
    const { width, height } = page.getSize();
    let x = (width - w) / 2;
    let y = margin;
    if (position === "bottom-right" || position === "top-right") x = width - margin - w;
    if (position === "bottom-left" || position === "top-left") x = margin;
    if (position === "top-center" || position === "top-left" || position === "top-right") y = height - margin - size;
    page.drawText(label, { x, y, font, size, color: rgb(r, g, b) });
    report(ctx, ((i + 1) / pages.length) * 100, `Page ${i + 1}`);
  }
}

export async function drawHeaderFooter(doc: PDFDocument, o: Record<string, unknown>, ctx: ToolRunContext): Promise<void> {
  const font = await getFont(doc);
  const pages = doc.getPages();
  const header = stringOpt(o, "header", "");
  const footer = stringOpt(o, "footer", "");
  const includeName = boolOpt(o, "includeName", false);
  const includeDate = boolOpt(o, "includeDate", false);
  const includePage = boolOpt(o, "includePage", false);
  const margin = numberOpt(o, "margin", 28);
  const size = numberOpt(o, "fontSize", 9);
  const fileName = stringOpt(o, "fileName", "document");
  const date = stringOpt(o, "date", new Date().toISOString().slice(0, 10));
  const [r, g, b] = parseColor(o.color, [0, 0, 0]);
  for (let i = 0; i < pages.length; i++) {
    assertAlive(ctx);
    const page = pages[i];
    const { width, height } = page.getSize();
    const topParts = [header, includeName ? fileName : "", includeDate ? date : ""].filter(Boolean);
    const bottomParts = [footer, includePage ? `${i + 1} / ${pages.length}` : ""].filter(Boolean);
    if (topParts.length) {
      const text = asciiSafe(topParts.join("   ·   "));
      page.drawText(text, { x: margin, y: height - margin - size, font, size: size, color: rgb(r, g, b) });
    }
    if (bottomParts.length) {
      const text = asciiSafe(bottomParts.join("   ·   "));
      page.drawText(text, { x: margin, y: margin, font, size: size, color: rgb(r, g, b) });
    }
    report(ctx, ((i + 1) / pages.length) * 100, `Page ${i + 1}`);
  }
}

export async function drawBates(doc: PDFDocument, o: Record<string, unknown>, ctx: ToolRunContext): Promise<void> {
  const font = await getFont(doc, true);
  const pages = doc.getPages();
  const prefix = asciiSafe(stringOpt(o, "prefix", "BATES-"));
  const digits = Math.max(3, Math.min(12, numberOpt(o, "digits", 6)));
  const start = Math.max(0, numberOpt(o, "start", 1));
  const position = (stringOpt(o, "position", "bottom-right") || "bottom-right") as StampPosition;
  const margin = numberOpt(o, "margin", 30);
  const size = numberOpt(o, "fontSize", 10);
  const [r, g, b] = parseColor(o.color, [0, 0, 0]);
  for (let i = 0; i < pages.length; i++) {
    assertAlive(ctx);
    const page = pages[i];
    const label = `${prefix}${String(start + i).padStart(digits, "0")}`;
    const w = textWidth(font, label, size);
    const { width, height } = page.getSize();
    const pos = positionFor(page, position, w, size, margin);
    page.drawText(label, { x: pos.x, y: pos.y, font, size, color: rgb(r, g, b) });
    report(ctx, ((i + 1) / pages.length) * 100, `Page ${i + 1}`);
  }
}

export async function drawDateStamp(doc: PDFDocument, o: Record<string, unknown>, ctx: ToolRunContext): Promise<void> {
  const date = stringOpt(o, "date", new Date().toISOString().slice(0, 10));
  await drawHeaderFooter(doc, {
    header: stringOpt(o, "text", date),
    footer: "",
    includeName: false,
    includeDate: false,
    includePage: false,
    fontSize: numberOpt(o, "fontSize", 11),
    color: o.color,
  }, ctx);
}

export interface AnnotationMark {
  type: "highlight" | "underline" | "strikeout" | "note" | "ink" | "rectangle";
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  text?: string;
  points?: Array<[number, number]>;
}

export async function applyMarks(doc: PDFDocument, marks: AnnotationMark[], ctx: ToolRunContext): Promise<void> {
  const pages = doc.getPages();
  const font = await getFont(doc);
  for (let i = 0; i < marks.length; i++) {
    assertAlive(ctx);
    const mark = marks[i];
    const page = pages[Math.max(0, Math.min(pages.length - 1, mark.page - 1))];
    if (!page) continue;
    const [r, g, b] = parseColor(mark.color, mark.type === "highlight" ? [1, 0.9, 0.2] : [1, 0, 0]);
    const opacity = mark.type === "highlight" ? 0.35 : 1;
    if (mark.type === "highlight" || mark.type === "strikeout") {
      page.drawRectangle({
        x: mark.x,
        y: mark.type === "highlight" ? mark.y : mark.y + mark.height / 2 - 0.5,
        width: Math.max(1, mark.width),
        height: mark.type === "highlight" ? Math.max(1, mark.height) : 1,
        color: rgb(r, g, b),
        opacity,
      });
    } else if (mark.type === "underline") {
      page.drawLine({ start: { x: mark.x, y: mark.y }, end: { x: mark.x + Math.max(1, mark.width), y: mark.y }, color: rgb(r, g, b), thickness: 1 });
    } else if (mark.type === "rectangle") {
      page.drawRectangle({ x: mark.x, y: mark.y, width: mark.width, height: mark.height, borderColor: rgb(r, g, b), borderWidth: 1.5, opacity: 0.6 });
    } else if (mark.type === "ink" && mark.points && mark.points.length > 1) {
      for (let p = 1; p < mark.points.length; p++) {
        const a = mark.points[p - 1], b2 = mark.points[p];
        page.drawLine({ start: { x: a[0], y: a[1] }, end: { x: b2[0], y: b2[1] }, color: rgb(r, g, b), thickness: 2 });
      }
    } else if (mark.type === "note" && mark.text) {
      const note = asciiSafe(mark.text).slice(0, 500);
      page.drawText(note, { x: mark.x, y: mark.y, font, size: 9, color: rgb(r, g, b) });
    }
    report(ctx, ((i + 1) / marks.length) * 100, `Mark ${i + 1}`);
  }
}

export async function drawSignature(
  doc: PDFDocument,
  pageIndex: number,
  x: number,
  y: number,
  text: string,
  ctx: ToolRunContext,
): Promise<void> {
  assertAlive(ctx);
  const page = doc.getPages()[pageIndex];
  if (!page) throw new Error("Page not found.");
  const font = await getFont(doc, true);
  page.drawText(asciiSafe(text), { x, y, font, size: 24, color: rgb(0.05, 0.1, 0.45) });
  page.drawLine({ start: { x, y: y - 4 }, end: { x: x + Math.min(260, textWidth(font, text, 24)), y: y - 4 }, thickness: 1, color: rgb(0.05, 0.1, 0.45) });
  report(ctx, 100, "Signed");
}

export function parseMarks(o: Record<string, unknown>): AnnotationMark[] {
  const raw = o.marks ?? o.annotations;
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((m): m is AnnotationMark => Boolean(m) && typeof m === "object").map((m) => ({
      type: (m.type as AnnotationMark["type"]) ?? "note",
      page: Number(m.page) || 1,
      x: Number(m.x) || 0,
      y: Number(m.y) || 0,
      width: Number(m.width) || 100,
      height: Number(m.height) || 20,
      color: typeof m.color === "string" ? m.color : undefined,
      text: typeof m.text === "string" ? m.text : undefined,
      points: Array.isArray(m.points) ? m.points as Array<[number, number]> : undefined,
    }));
  } catch {
    throw new Error("Annotations must be a JSON array.");
  }
}
