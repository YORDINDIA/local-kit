// Low-level PDF structure inspection using @cantoo/pdf-lib object access.

import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "@cantoo/pdf-lib";
import type { ToolRunContext } from "../../../core/types";
import { assertAlive, humanBytes, report } from "./pdf";

// @cantoo/pdf-lib's typed lookup() throws when a key is absent. Inspection must be
// tolerant of partial PDFs, so look the key up untyped and check its class.
function dictAt(node: PDFDict, key: string): PDFDict | undefined {
  try {
    const value = node.lookup(PDFName.of(key));
    return value instanceof PDFDict ? value : undefined;
  } catch { return undefined; }
}

function arrayAt(node: PDFDict, key: string): PDFArray | undefined {
  try {
    const value = node.lookup(PDFName.of(key));
    return value instanceof PDFArray ? value : undefined;
  } catch { return undefined; }
}

export interface StructureReport {
  version: string;
  pages: number;
  encrypted: boolean;
  linearized: boolean;
  tagged: boolean;
  fonts: string[];
  colorSpaces: string[];
  annotations: number;
  images: number;
  attachments: string[];
  pageSizes: Array<{ page: number; width: number; height: number; rotation: number; cropBox: string }>;
  metadata: Record<string, string>;
}

export async function inspectStructure(doc: PDFDocument, ctx: ToolRunContext): Promise<StructureReport> {
  assertAlive(ctx);
  const pages = doc.getPages();
  const fonts = new Set<string>();
  const colorSpaces = new Set<string>();
  let annotations = 0;
  let images = 0;
  const pageSizes: StructureReport["pageSizes"] = [];
  for (let i = 0; i < pages.length; i++) {
    assertAlive(ctx);
    const page = pages[i];
    const size = page.getSize();
    const crop = page.getCropBox();
    pageSizes.push({
      page: i + 1,
      width: Math.round(size.width),
      height: Math.round(size.height),
      rotation: page.getRotation().angle,
      cropBox: `${Math.round(crop.x)},${Math.round(crop.y)} ${Math.round(crop.width)}x${Math.round(crop.height)}`,
    });
    const resources = page.node.Resources();
    if (resources) {
      const fontDict = dictAt(resources, "Font");
      if (fontDict) for (const [, v] of fontDict.entries()) {
        const font = v instanceof PDFRawStream ? v.dict : (v as PDFDict | undefined);
        const base = font?.lookup?.(PDFName.of("BaseFont"));
        if (base) fonts.add(base.toString().replace(/^\//, ""));
      }
      const csDict = dictAt(resources, "ColorSpace");
      if (csDict) for (const [, v] of csDict.entries()) {
        const name = (v as { toString?: () => string })?.toString?.() ?? "unknown";
        colorSpaces.add(name.replace(/^\//, ""));
      }
      const xObjects = dictAt(resources, "XObject");
      if (xObjects) for (const [, v] of xObjects.entries()) {
        if (v instanceof PDFRawStream) {
          const subtype = v.dict.lookup(PDFName.of("Subtype"));
          if (subtype?.toString() === "/Image") {
            images += 1;
            const cs = v.dict.lookup(PDFName.of("ColorSpace"));
            if (cs) colorSpaces.add(cs.toString().replace(/^\//, ""));
          }
        }
      }
    }
    const annots = arrayAt(page.node, "Annots");
    if (annots) annotations += annots.size();
    report(ctx, ((i + 1) / pages.length) * 80, `Page ${i + 1}`);
  }
  const catalog = doc.catalog;
  const names = dictAt(catalog, "Names");
  let embedded = names ? dictAt(names, "EmbeddedFiles") : undefined;
  if (!embedded) {
    // Some PDFs store embedded files directly under /Names as an array.
    const direct = names ? arrayAt(names, "Names") : undefined;
    if (direct) embedded = direct as unknown as PDFDict;
  }
  const attachments: string[] = [];
  if (embedded instanceof PDFDict) {
    const tree = arrayAt(embedded, "Names");
    if (tree) for (let i = 0; i < tree.size(); i += 2) {
      const spec = tree.get(i);
      if (spec instanceof PDFDict) {
        const f = spec.lookup(PDFName.of("F"));
        const uf = spec.lookup(PDFName.of("UF"));
        const name = uf?.toString() || f?.toString() || `attachment-${i / 2 + 1}`;
        attachments.push(name.replace(/^\//, ""));
      }
    }
  }
  const header = await doc.save({ useObjectStreams: false });
  const version = /%PDF-(\d\.\d)/.exec(String.fromCharCode(...header.subarray(0, 8)))?.[1] ?? "unknown";
  const metadata: Record<string, string> = {};
  const info = (doc as unknown as { info?: PDFDict }).info;
  if (info) {
    for (const [key, value] of info.entries()) {
      const v = value?.toString?.() ?? "";
      if (v && !/^\/\//.test(v)) metadata[key.toString().replace(/^\//, "")] = v.replace(/^\//, "");
    }
  }
  report(ctx, 100, "Done");
  return {
    version,
    pages: pages.length,
    encrypted: doc.isEncrypted,
    linearized: /Linearized/.test(new TextDecoder().decode(header.subarray(0, Math.min(2048, header.length)))),
    tagged: Boolean(catalog.lookup(PDFName.of("MarkInfo"))),
    fonts: [...fonts],
    colorSpaces: [...colorSpaces],
    annotations,
    images,
    attachments,
    pageSizes,
    metadata,
  };
}

/** Extract embedded file attachment bytes from the /Names -> /EmbeddedFiles tree. */
export async function extractAttachments(
  doc: PDFDocument,
  ctx: ToolRunContext,
): Promise<Array<{ name: string; blob: Blob }>> {
  assertAlive(ctx);
  const names = dictAt(doc.catalog, "Names");
  const embedded = names ? dictAt(names, "EmbeddedFiles") : undefined;
  const tree = embedded ? arrayAt(embedded, "Names") : undefined;
  if (!tree) return [];
  const out: Array<{ name: string; blob: Blob }> = [];
  for (let i = 0; i + 1 < tree.size(); i += 2) {
    assertAlive(ctx);
    const spec = tree.get(i + 1);
    if (!(spec instanceof PDFDict)) continue;
    const ef = dictAt(spec, "EF");
    const stream = ef?.lookup(PDFName.of("F")) ?? ef?.lookup(PDFName.of("UF"));
    if (!(stream instanceof PDFRawStream)) continue;
    let bytes: Uint8Array;
    try { bytes = decodePDFRawStream(stream).decode(); } catch { bytes = stream.contents; }
    const nameObj = spec.lookup(PDFName.of("UF")) ?? spec.lookup(PDFName.of("F"));
    const name = (nameObj?.toString?.() ?? `attachment-${i / 2 + 1}`).replace(/^\//, "");
    out.push({ name, blob: new Blob([bytes as BlobPart], { type: "application/octet-stream" }) });
    report(ctx, ((i + 2) / tree.size()) * 100, `Attachment ${i / 2 + 1}`);
  }
  return out;
}

export interface SizeBreakdown {
  total: number;
  pages: number;
  images: number;
  fonts: number;
  other: number;
  largestImages: Array<{ name: string; size: number }>;
}

export async function analyzeSize(doc: PDFDocument, bytes: Uint8Array, ctx: ToolRunContext): Promise<SizeBreakdown> {
  assertAlive(ctx);
  const pages = doc.getPages();
  const sizes: number[] = [];
  for (const page of pages) {
    assertAlive(ctx);
    const content = page.node.Contents();
    let n = 0;
    if (content instanceof PDFRawStream) n = content.contents.length;
    else if (content instanceof PDFArray) {
      for (let i = 0; i < content.size(); i++) {
        const s = content.get(i);
        if (s instanceof PDFRawStream) n += s.contents.length;
      }
    }
    sizes.push(n);
  }
  let imageBytes = 0;
  const largestImages: Array<{ name: string; size: number }> = [];
  for (const page of pages) {
    const resources = page.node.Resources();
    const xObjects = resources instanceof PDFDict ? dictAt(resources, "XObject") : undefined;
    if (!xObjects) continue;
    for (const [key, value] of xObjects.entries()) {
      if (!(value instanceof PDFRawStream)) continue;
      if (value.dict.lookup(PDFName.of("Subtype"))?.toString() !== "/Image") continue;
      let size = value.contents.length;
      try { size = decodePDFRawStream(value).decode().length; } catch { /* keep raw size */ }
      imageBytes += size;
      largestImages.push({ name: key.toString().replace(/^\//, ""), size });
    }
  }
  largestImages.sort((a, b) => b.size - a.size);
  const pageBytes = sizes.reduce((a, b) => a + b, 0);
  const used = pageBytes + imageBytes;
  const total = bytes.length;
  const fonts = Math.max(0, Math.round((total - used) * 0.15));
  return {
    total,
    pages: pageBytes,
    images: imageBytes,
    fonts,
    other: Math.max(0, total - used - fonts),
    largestImages: largestImages.slice(0, 10).map((i) => ({ ...i, size: i.size })),
  };
}

export function formatSizeTable(report: SizeBreakdown): string {
  const rows: Array<[string, string]> = [
    ["Total file", humanBytes(report.total)],
    ["Page content", humanBytes(report.pages)],
    ["Embedded images", humanBytes(report.images)],
    ["Fonts (estimate)", humanBytes(report.fonts)],
    ["Other", humanBytes(report.other)],
  ];
  return rows.map(([k, v]) => `| ${k} | ${v} |`).join("\n");
}
