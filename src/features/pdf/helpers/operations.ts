// Page-level PDF operations shared by multiple tool modules.

import { PDFDocument, degrees } from "@cantoo/pdf-lib";
import type { ToolRunContext, ToolRunInput } from "../../../core/types";
import {
  assertAlive, boolOpt, loadPdf, numberOpt, parseOptions, parsePageRanges,
  pdfResult, readBytes, requireFiles, report, savePdf, safeName, stringOpt,
} from "./pdf";

export type Output = ReturnType<typeof pdfResult>;

export async function mergePdfs(input: ToolRunInput, ctx: ToolRunContext): Promise<Output> {
  const files = requireFiles(input);
  const o = parseOptions(input);
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    assertAlive(ctx);
    const bytes = await readBytes(files[i], ctx);
    const src = await loadPdf(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
    report(ctx, ((i + 1) / files.length) * 100, `Merged ${files[i].name}`);
  }
  const file = await savePdf(out, outputName(o, "merged.pdf"), ctx);
  return pdfResult([file], { pages: out.getPageCount(), sources: files.length });
}

export async function selectPages(
  input: ToolRunInput,
  ctx: ToolRunContext,
  mode: "extract" | "delete" | "odd-even" = "extract",
): Promise<Output> {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const o = parseOptions(input);
  const src = await loadPdf(bytes);
  const total = src.getPageCount();
  let keep: number[];
  if (mode === "odd-even") {
    const which = stringOpt(o, "which", "odd");
    keep = which === "even"
      ? Array.from({ length: total }, (_, i) => (i % 2 === 1 ? i : -1)).filter((i) => i >= 0)
      : Array.from({ length: total }, (_, i) => (i % 2 === 0 ? i : -1)).filter((i) => i >= 0);
  } else {
    keep = parsePageRanges(o.pages ?? o.ranges, total);
  }
  const remove = new Set(mode === "delete" ? keep : []);
  const final = mode === "delete"
    ? src.getPageIndices().filter((i) => !remove.has(i))
    : keep;
  if (!final.length) throw new Error("No pages selected.");
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, final);
  copied.forEach((p) => out.addPage(p));
  report(ctx, 100, "Done");
  const saved = await savePdf(out, safeName(file.name, mode === "delete" ? "edited" : "pages"), ctx);
  return pdfResult([saved], { originalPages: total, outputPages: final.length });
}

export async function splitPdf(input: ToolRunInput, ctx: ToolRunContext): Promise<Output> {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const o = parseOptions(input);
  const src = await loadPdf(bytes);
  const total = src.getPageCount();
  const mode = stringOpt(o, "mode", "ranges");
  const groups: number[][] = [];
  if (mode === "each") {
    for (let i = 0; i < total; i++) groups.push([i]);
  } else if (mode === "every-n") {
    const n = Math.max(1, numberOpt(o, "pagesPerFile", 1));
    for (let i = 0; i < total; i += n) groups.push(Array.from({ length: Math.min(n, total - i) }, (_, k) => i + k));
  } else {
    const ranges = parsePageRanges(o.pages ?? o.ranges, total);
    if (boolOpt(o, "oneFilePerRange", false)) {
      for (const p of ranges) groups.push([p]);
    } else {
      groups.push(ranges);
    }
  }
  const files: Array<{ name: string; blob: Blob }> = [];
  for (let i = 0; i < groups.length; i++) {
    assertAlive(ctx);
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, groups[i]);
    copied.forEach((p) => out.addPage(p));
    const saved = await savePdf(out, safeName(file.name, `part-${i + 1}`), ctx);
    files.push(saved);
    report(ctx, ((i + 1) / groups.length) * 100, `Part ${i + 1}`);
  }
  return pdfResult(files, { parts: files.length, pages: total }, files.length > 1 ? "Multiple pages were produced; download as separate files or ZIP." : undefined);
}

export async function reorderPages(input: ToolRunInput, ctx: ToolRunContext): Promise<Output> {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const o = parseOptions(input);
  const src = await loadPdf(bytes);
  const total = src.getPageCount();
  let order: number[];
  const raw = o.order;
  if (typeof raw === "string" && raw.trim()) {
    order = raw.split(/[,\s]+/).filter(Boolean).map((p) => {
      const n = Number(p);
      if (!Number.isInteger(n) || n < 1 || n > total) throw new Error(`Invalid page number: ${p}`);
      return n - 1;
    });
  } else if (Array.isArray(raw)) {
    order = raw.map((p) => Number(p) - 1);
  } else if (typeof raw === "object" && raw !== null) {
    order = Object.entries(raw as Record<string, unknown>)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, v]) => Number(v) - 1);
  } else {
    // Movement instruction: move page `from` to position `to`.
    const from = Math.max(0, Math.min(total - 1, numberOpt(o, "from", 1) - 1));
    const to = Math.max(0, Math.min(total - 1, numberOpt(o, "to", total) - 1));
    order = src.getPageIndices();
    const [moved] = order.splice(from, 1);
    order.splice(to, 0, moved);
  }
  if (order.length !== total || new Set(order).size !== total) throw new Error("Order must list every page exactly once.");
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, order);
  copied.forEach((p) => out.addPage(p));
  report(ctx, 100, "Done");
  return pdfResult([await savePdf(out, safeName(file.name, "reordered"), ctx)], { pages: total });
}

export async function transformPages(
  input: ToolRunInput,
  ctx: ToolRunContext,
  op: "rotate" | "duplicate" | "reverse",
): Promise<Output> {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const o = parseOptions(input);
  const src = await loadPdf(bytes);
  const out = await PDFDocument.create();
  const indices = src.getPageIndices();
  const targets = op === "reverse" ? [...indices].reverse() : indices;
  for (let i = 0; i < targets.length; i++) {
    assertAlive(ctx);
    const [page] = await out.copyPages(src, [targets[i]]);
    const rotation = op === "rotate" ? numberOpt(o, "degrees", 90) : 0;
    const all = !o.pages || stringOpt(o, "pages") === "all";
    const selected = all || parsePageRanges(o.pages, indices.length).includes(targets[i]);
    if (op === "rotate" && selected) page.setRotation(degreesFrom(normalizeAngle(page.getRotation().angle + rotation)));
    out.addPage(page);
    if (op === "duplicate" && (!o.pages || stringOpt(o, "pages") === "all" || parsePageRanges(o.pages, indices.length).includes(targets[i]))) {
      const [copy] = await out.copyPages(src, [targets[i]]);
      out.addPage(copy);
    }
    report(ctx, ((i + 1) / targets.length) * 100, `Page ${i + 1}`);
  }
  const suffix = op === "rotate" ? "rotated" : op === "duplicate" ? "duplicated" : "reversed";
  return pdfResult([await savePdf(out, safeName(file.name, suffix), ctx)], { pages: out.getPageCount() });
}

function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}
function degreesFrom(n: number): ReturnType<typeof degrees> { return degrees(n); }

// The typed name, with .pdf appended when missing. Empty input keeps the fallback name.
function outputName(o: Record<string, unknown>, fallback: string): string {
  const raw = String(o.outputName ?? "").trim();
  if (!raw) return fallback;
  return /\.pdf$/i.test(raw) ? raw : raw + ".pdf";
}

export async function mosaicPages(
  input: ToolRunInput,
  ctx: ToolRunContext,
  op: "n-up" | "booklet" | "interleave",
): Promise<Output> {
  const files = requireFiles(input, op === "interleave" ? 2 : 1);
  const o = parseOptions(input);
  const first = await loadPdf(await readBytes(files[0], ctx));
  const out = await PDFDocument.create();
  if (op === "interleave") {
    const second = await loadPdf(await readBytes(files[1], ctx));
    const a = await out.copyPages(first, first.getPageIndices());
    const b = await out.copyPages(second, second.getPageIndices());
    const backFirst = boolOpt(o, "backFirst", false);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      assertAlive(ctx);
      if (backFirst && b[i]) out.addPage(b[i]);
      if (a[i]) out.addPage(a[i]);
      if (!backFirst && b[i]) out.addPage(b[i]);
      report(ctx, ((i + 1) / Math.max(a.length, b.length)) * 100, `Pair ${i + 1}`);
    }
  } else {
    const perSheet = op === "n-up" ? Math.max(2, numberOpt(o, "perSheet", 4)) : 2;
    const indices = first.getPageIndices();
    const copies = await out.copyPages(first, indices);
    if (op === "booklet") {
      const ordered = arrangeBooklet(copies);
      for (let i = 0; i < ordered.length; i += perSheet) {
        assertAlive(ctx);
        const sheet = await out.addPage();
        const group = ordered.slice(i, i + perSheet);
        await placePagesOnSheet(out, sheet, group, perSheet);
        report(ctx, ((i + 1) / ordered.length) * 100, `Sheet ${Math.floor(i / perSheet) + 1}`);
      }
    } else {
      for (let i = 0; i < copies.length; i += perSheet) {
        assertAlive(ctx);
        const sheet = await out.addPage();
        await placePagesOnSheet(out, sheet, copies.slice(i, i + perSheet), perSheet);
        report(ctx, ((i + 1) / copies.length) * 100, `Sheet ${Math.floor(i / perSheet) + 1}`);
      }
    }
  }
  const suffix = op === "n-up" ? "n-up" : op === "booklet" ? "booklet" : "interleaved";
  return pdfResult([await savePdf(out, outputName(o, safeName(files[0].name, suffix)), ctx)], { pages: out.getPageCount() });
}

function arrangeBooklet<T>(pages: T[]): T[] {
  const n = Math.ceil(pages.length / 4) * 4;
  const out: T[] = [];
  for (let i = 0; i < n / 2; i += 2) {
    const a = pages[i], b = pages[i + 1];
    const c = pages[n - i - 2], d = pages[n - i - 1];
    if (a) out.push(a);
    if (b) out.push(b);
    if (c) out.push(c);
    if (d) out.push(d);
  }
  return out.filter(Boolean);
}

/** Place copied source pages onto a larger sheet using embedded form XObjects. */
async function placePagesOnSheet(
  out: PDFDocument,
  sheet: import("@cantoo/pdf-lib").PDFPage,
  pages: import("@cantoo/pdf-lib").PDFPage[],
  perSheet: number,
): Promise<void> {
  const [first] = pages;
  if (!first) return;
  const cols = Math.ceil(Math.sqrt(perSheet));
  const rows = Math.ceil(perSheet / cols);
  const { width, height } = first.getSize();
  sheet.setSize(width * cols, height * rows);
  for (let j = 0; j < pages.length; j++) {
    const embedded = await out.embedPage(pages[j]);
    const col = j % cols;
    const row = rows - 1 - Math.floor(j / cols);
    sheet.drawPage(embedded, { x: col * width, y: row * height, width, height });
  }
}

export async function resizePages(input: ToolRunInput, ctx: ToolRunContext, op: "crop" | "resize" | "margins"): Promise<Output> {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const o = parseOptions(input);
  const src = await loadPdf(bytes);
  const out = await PDFDocument.create();
  const copies = await out.copyPages(src, src.getPageIndices());
  const presets: Record<string, [number, number]> = {
    A4: [595.28, 841.89], Letter: [612, 792], A3: [841.89, 1190.55], A5: [419.53, 595.28], Legal: [612, 1008],
  };
  for (let i = 0; i < copies.length; i++) {
    assertAlive(ctx);
    const page = copies[i];
    const size = page.getSize();
    if (op === "crop") {
      const left = numberOpt(o, "left", 0), right = numberOpt(o, "right", 0);
      const top = numberOpt(o, "top", 0), bottom = numberOpt(o, "bottom", 0);
      page.setCropBox(left, bottom, Math.max(1, size.width - left - right), Math.max(1, size.height - top - bottom));
    } else if (op === "resize") {
      const paper = stringOpt(o, "paper", "A4");
      const target = presets[paper] ?? presets.A4;
      const landscape = boolOpt(o, "landscape", false);
      page.setSize(...(landscape ? [target[1], target[0]] as [number, number] : target));
    } else {
      const m = numberOpt(o, "margin", 36);
      page.setSize(size.width + m * 2, size.height + m * 2);
    }
    out.addPage(page);
    report(ctx, ((i + 1) / copies.length) * 100, `Page ${i + 1}`);
  }
  const suffix = op === "crop" ? "cropped" : op === "resize" ? "resized" : "margins";
  return pdfResult([await savePdf(out, safeName(file.name, suffix), ctx)], { pages: copies.length });
}
