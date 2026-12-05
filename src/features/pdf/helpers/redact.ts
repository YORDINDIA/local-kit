// Secure redaction: rasterize pages, paint over regions, rebuild a text-free PDF.
// The original text layer is discarded, so redacted content cannot be recovered
// from the output file.

import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolRunContext } from "../../../core/types";
import { loadPdf, assertAlive, report, makeCanvas, canvasToBlob, safeName } from "./pdf";
import { openWithEmptyPassword, destroy } from "./pdfjs";

export interface RedactRegion {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
}

export interface RedactResult {
  blob: Blob;
  regions: number;
  pages: number;
}

export async function redactPdf(
  bytes: Uint8Array,
  fileName: string,
  regions: RedactRegion[],
  ctx: ToolRunContext,
  dpi = 150,
): Promise<RedactResult> {
  assertAlive(ctx);
  if (!regions.length) throw new Error("No redaction regions were provided.");
  const doc = await openWithEmptyPassword(bytes);
  const out = await PDFDocument.create();
  const scale = dpi / 72;
  let painted = 0;
  try {
    for (let i = 0; i < doc.numPages; i++) {
      assertAlive(ctx);
      const page = await doc.getPage(i + 1);
      const viewport = page.getViewport({ scale });
      const canvas = makeCanvas(Math.floor(viewport.width), Math.floor(viewport.height));
      if (!canvas) throw new Error("Canvas is not available for redaction.");
      const c = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (!c) throw new Error("2D canvas context is unavailable.");
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas: canvas as never, canvasContext: c as never, viewport }).promise;
      c.fillStyle = "#000000";
      for (const r of regions) {
        if (r.page !== i + 1) continue;
        c.fillRect(r.x * scale, (viewport.height - (r.y + r.height) * scale), Math.max(1, r.width * scale), Math.max(1, r.height * scale));
        painted += 1;
      }
      const png = await canvasToBlob(canvas, "image/png");
      const bytesPng = new Uint8Array(await png.arrayBuffer());
      const image = await out.embedPng(bytesPng);
      const pdfPage = out.addPage([viewport.width / scale, viewport.height / scale]);
      pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width / scale, height: viewport.height / scale });
      page.cleanup();
      report(ctx, ((i + 1) / doc.numPages) * 100, `Redacted page ${i + 1}`);
    }
  } finally {
    await destroy(doc);
  }
  const saved = await out.save({ useObjectStreams: true });
  return {
    blob: new Blob([saved as BlobPart], { type: "application/pdf" }),
    regions: painted,
    pages: doc.numPages,
  };
}

/** Find text occurrences and return their bounding boxes in PDF points. */
export async function findTextRegions(
  bytes: Uint8Array,
  terms: string[],
  ctx: ToolRunContext,
): Promise<RedactRegion[]> {
  assertAlive(ctx);
  const doc = await openWithEmptyPassword(bytes);
  const regions: RedactRegion[] = [];
  const needles = terms.map((t) => t.trim().toLowerCase()).filter(Boolean);
  try {
    for (let i = 0; i < doc.numPages; i++) {
      assertAlive(ctx);
      const page = await doc.getPage(i + 1);
      const content = await page.getTextContent();
      const joined = content.items.map((item) => ("str" in item ? String(item.str) : "")).join(" ");
      const lower = joined.toLowerCase();
      for (const needle of needles) {
        let from = 0;
        while ((from = lower.indexOf(needle, from)) !== -1) {
          // Map the character range back onto text items using cumulative lengths.
          let cursor = 0;
          const start = from;
          const end = from + needle.length;
          for (const item of content.items) {
            if (!("str" in item) || !item.transform) continue;
            const str = String(item.str);
            const s = cursor, e = cursor + str.length;
            if (s < end && e > start) {
              const x = item.transform[4];
              const y = item.transform[5] - Math.abs(item.transform[3] || 10);
              const width = Math.max(4, (item.width ?? str.length * 6));
              const height = Math.abs(item.transform[3] || 12) * 1.2;
              regions.push({ page: i + 1, x: x - 1, y: y - 1, width: width + 2, height: height + 2, text: needle });
            }
            cursor = e + 1;
          }
          from += needle.length;
        }
      }
      page.cleanup();
      report(ctx, ((i + 1) / doc.numPages) * 70, `Scanning page ${i + 1}`);
    }
  } finally {
    await destroy(doc);
  }
  return regions;
}

export function parseRegions(raw: unknown): RedactRegion[] {
  if (Array.isArray(raw)) {
    return raw.filter((r) => r && typeof r === "object").map((r) => ({
      page: Math.max(1, Number((r as RedactRegion).page) || 1),
      x: Number((r as RedactRegion).x) || 0,
      y: Number((r as RedactRegion).y) || 0,
      width: Math.max(1, Number((r as RedactRegion).width) || 10),
      height: Math.max(1, Number((r as RedactRegion).height) || 10),
      text: (r as RedactRegion).text,
    }));
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    return parseRegions(JSON.parse(raw));
  } catch {
    throw new Error("Redaction regions must be a JSON array of {page,x,y,width,height}.");
  }
}
