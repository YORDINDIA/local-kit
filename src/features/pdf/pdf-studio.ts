// Canonical impl for the combined PDF workspace and its aliases.

import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolImplementation, ToolResult } from "../../core/types";
import {
  loadPdf, parseOptions, readBytes, requireFiles, report, savePdf, safeName, stringOpt,
} from "./helpers/pdf";
import { renderPages } from "./helpers/pdfjs";
import { mergePdfs, reorderPages, resizePages, selectPages, splitPdf, transformPages } from "./helpers/operations";
import { applyMarks, drawWatermark, parseMarks } from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "studio");

  if (mode === "flatten") {
    const file = requireFiles(input)[0];
    const doc = await loadPdf(await readBytes(file, ctx));
    let fields = 0;
    try { fields = doc.getForm().getFields().length; } catch { /* no form */ }
    doc.getForm().flatten();
    return {
      files: [await savePdf(doc, safeName(file.name, "flat"), ctx)],
      metadata: { fields, pages: doc.getPageCount() },
      notice: fields ? "Filled form values are now fixed page content." : "This PDF has no AcroForm fields to flatten.",
    };
  }
  if (mode === "viewer") {
    const file = requireFiles(input)[0];
    const bytes = await readBytes(file, ctx);
    const preview = await renderPages(bytes, { format: "png", scale: 1.2, pages: [1] }, ctx);
    return {
      preview: { kind: "pdf", mime: "application/pdf", data: preview[0]?.blob, caption: file.name },
      metadata: { pages: preview.length, name: file.name },
    };
  }
  if (mode === "organizer") {
    const sub = stringOpt(o, "op", "reorder");
    if (sub === "rotate") return transformPages(input, ctx, "rotate");
    if (sub === "delete") return selectPages(input, ctx, "delete");
    if (sub === "extract") return selectPages(input, ctx, "extract");
    if (sub === "crop") return resizePages(input, ctx, "crop");
    return reorderPages(input, ctx);
  }
  if (mode === "editor") {
    const file = requireFiles(input)[0];
    const doc = await loadPdf(await readBytes(file, ctx));
    const marks = parseMarks(o);
    if (marks.length) await applyMarks(doc, marks, ctx);
    if (stringOpt(o, "watermark")) await drawWatermark(doc, { text: stringOpt(o, "watermark") }, ctx);
    const files = [await savePdf(doc, safeName(file.name, "edited"), ctx)];
    report(ctx, 100, "Done");
    return { files, metadata: { pages: doc.getPageCount(), marks: marks.length } };
  }

  // Studio default: optional merge of several PDFs, otherwise pass through.
  const files = requireFiles(input);
  if (files.length > 1) return mergePdfs(input, ctx);
  const file = files[0];
  const bytes = await readBytes(file, ctx);
  const fresh = await PDFDocument.create();
  const src = await loadPdf(bytes);
  const copied = await fresh.copyPages(src, src.getPageIndices());
  copied.forEach((p) => fresh.addPage(p));
  return {
    files: [await savePdf(fresh, safeName(file.name, "studio"), ctx)],
    metadata: { pages: fresh.getPageCount() },
  };
};
export default impl;
