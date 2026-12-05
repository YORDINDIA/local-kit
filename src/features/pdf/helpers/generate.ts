// Document-to-PDF generation helpers. Parsing is done locally with DOMParser
// and fflate; no network access. No DOM access at module load.

import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "@cantoo/pdf-lib";
import { unzipSync as unzipSyncSync } from "fflate";
import type { ToolRunContext } from "../../../core/types";
import { assertAlive, report } from "./pdf";
import { parseColor } from "./stamp";

export interface TextLayoutOptions {
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  margin?: number;
  pageSize?: [number, number];
  color?: unknown;
}

interface Line { text: string; size: number; bold: boolean; gap: number; indent: number; color?: [number, number, number] }

export async function buildTextPdf(lines: Line[], o: TextLayoutOptions, ctx: ToolRunContext): Promise<Blob> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pageW, pageH] = o.pageSize ?? [595.28, 841.89];
  const margin = o.margin ?? 56;
  const baseSize = o.fontSize ?? 12;
  const fallback = parseColor(o.color, [0, 0, 0]);
  let page: PDFPage = doc.addPage([pageW, pageH]);
  let y = pageH - margin;
  const maxWidth = pageW - margin * 2;
  const wrap = (line: Line): string[] => {
    const font = line.bold ? bold : regular;
    const words = line.text.split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    const out: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, line.size) <= maxWidth - line.indent) current = candidate;
      else { if (current) out.push(current); current = word; }
    }
    if (current) out.push(current);
    return out;
  };
  for (let i = 0; i < lines.length; i++) {
    assertAlive(ctx);
    const line = lines[i];
    const font: PDFFont = line.bold ? bold : regular;
    const parts = wrap(line);
    for (const part of parts) {
      const h = line.size * (o.lineHeight ?? 1.35);
      if (y - h < margin) {
        page = doc.addPage([pageW, pageH]);
        y = pageH - margin;
      }
      const [r, g, b] = line.color ?? fallback;
      page.drawText(part.replace(/[^\x20-\x7E]/g, "?"), {
        x: margin + line.indent,
        y: y - line.size,
        size: line.size,
        font,
        color: rgb(r, g, b),
      });
      y -= h;
    }
    y -= line.gap;
    report(ctx, ((i + 1) / lines.length) * 90, `Line ${i + 1}`);
  }
  report(ctx, 100, "Done");
  return new Blob([(await doc.save({ useObjectStreams: true })) as BlobPart], { type: "application/pdf" });
}

export function plainTextLines(text: string, fontSize: number): Line[] {
  return text.split(/\r?\n/).map((t) => ({ text: t, size: fontSize, bold: false, gap: 0, indent: 0 }));
}

export function markdownLines(md: string, fontSize: number): Line[] {
  const out: Line[] = [];
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (/^#{1,6}\s/.test(line)) {
      const level = /^#+/.exec(line)?.[0].length ?? 1;
      out.push({ text: line.replace(/^#+\s*/, ""), size: fontSize + (7 - level) * 2, bold: true, gap: 6, indent: 0 });
    } else if (/^[-*+]\s/.test(line)) {
      out.push({ text: `• ${line.replace(/^[-*+]\s/, "")}`, size: fontSize, bold: false, gap: 0, indent: 14 });
    } else if (/^\d+[.)]\s/.test(line)) {
      out.push({ text: line, size: fontSize, bold: false, gap: 0, indent: 14 });
    } else if (/^>\s/.test(line)) {
      out.push({ text: line.replace(/^>\s*/, ""), size: fontSize, bold: false, gap: 2, indent: 22 });
    } else if (/^```/.test(line)) {
      out.push({ text: line.replace(/^```/, ""), size: fontSize - 1, bold: false, gap: 0, indent: 22, color: [0.2, 0.2, 0.3] });
    } else if (!line.trim()) {
      out.push({ text: "", size: fontSize, bold: false, gap: 4, indent: 0 });
    } else {
      out.push({ text: stripInline(line), size: fontSize, bold: false, gap: 0, indent: 0 });
    }
  }
  return out;
}

function stripInline(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

/** Extract visible text from sanitized HTML using the browser parser. */
export function htmlLines(html: string, fontSize: number): Line[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed").forEach((n) => n.remove());
  const out: Line[] = [];
  const walk = (node: Element, depth: number) => {
    for (const child of Array.from(node.children)) {
      const tag = child.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) {
        out.push({ text: child.textContent?.trim() ?? "", size: fontSize + (7 - Number(tag[1])) * 2, bold: true, gap: 6, indent: 0 });
      } else if (tag === "p" || tag === "li" || tag === "blockquote") {
        out.push({ text: child.textContent?.replace(/\s+/g, " ").trim() ?? "", size: fontSize, bold: false, gap: 4, indent: tag === "li" ? 14 : 0 });
      } else if (tag === "br") {
        out.push({ text: "", size: fontSize, bold: false, gap: 0, indent: 0 });
      } else if (tag === "div" || tag === "section" || tag === "article") {
        walk(child, depth + 1);
      }
    }
  };
  walk(doc.body, 0);
  if (!out.length) {
    const text = doc.body.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (text) out.push({ text, size: fontSize, bold: false, gap: 0, indent: 0 });
  }
  return out.filter((l) => l.text || l.gap);
}

export async function unzipFiles(bytes: Uint8Array): Promise<Record<string, Uint8Array>> {
  const { unzipSync } = await import("fflate");
  return unzipSync(bytes);
}

export function parseXml(xml: string): Document {
  return new DOMParser().parseFromString(xml, "application/xml");
}

export function docxLines(bytes: Uint8Array, fontSize: number): Line[] {
  const files = unzipSyncSync(bytes);
  const xml = files["word/document.xml"];
  if (!xml) throw new Error("This DOCX has no word/document.xml.");
  const parsed = parseXml(new TextDecoder().decode(xml));
  const out: Line[] = [];
  for (const p of Array.from(parsed.getElementsByTagName("w:p"))) {
    const text = Array.from(p.getElementsByTagName("w:t")).map((t) => t.textContent ?? "").join("").trim();
    const style = p.getElementsByTagName("w:pStyle")[0]?.getAttribute("w:val") ?? "";
    const heading = /Heading(\d)/.exec(style);
    if (text) out.push({
      text,
      size: heading ? fontSize + (7 - Math.min(6, Number(heading[1]))) * 2 : fontSize,
      bold: Boolean(heading),
      gap: 2,
      indent: 0,
    });
  }
  return out;
}

export function pptxLines(bytes: Uint8Array, fontSize: number): Line[] {
  const files = unzipSyncSync(bytes);
  const slides = Object.keys(files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => Number(/slide(\d+)/.exec(a)?.[1]) - Number(/slide(\d+)/.exec(b)?.[1]));
  if (!slides.length) throw new Error("This PPTX has no slide XML.");
  const out: Line[] = [];
  for (let i = 0; i < slides.length; i++) {
    if (i > 0) out.push({ text: "", size: fontSize, bold: false, gap: 0, indent: 0 });
    const parsed = parseXml(new TextDecoder().decode(files[slides[i]]));
    const textNodes = Array.from(parsed.getElementsByTagName("a:t")).map((t) => t.textContent?.trim()).filter(Boolean) as string[];
    out.push({ text: `Slide ${i + 1}`, size: fontSize + 4, bold: true, gap: 4, indent: 0 });
    for (const t of textNodes) out.push({ text: t, size: fontSize, bold: false, gap: 1, indent: 10 });
  }
  return out;
}
