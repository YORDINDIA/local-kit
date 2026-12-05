// Canonical impl for PDF metadata, structure and analysis aliases.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { humanBytes, loadPdf, parseOptions, readBytes, requireFiles, safeName, savePdf, stringOpt, zipBlobs } from "./helpers/pdf";
import { inspectStructure, analyzeSize, formatSizeTable, extractAttachments } from "./helpers/inspect";
import { PDFName } from "@cantoo/pdf-lib";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "inspect");
  const doc = await loadPdf(await readBytes(file, ctx));

  if (mode === "remove-metadata") {
    doc.setTitle(""); doc.setAuthor(""); doc.setSubject(""); doc.setKeywords([]);
    doc.setCreator(""); doc.setProducer("");
    doc.setCreationDate(new Date(0)); doc.setModificationDate(new Date(0));
    if (doc.catalog.lookup(PDFName.of("Metadata"))) doc.catalog.delete(PDFName.of("Metadata"));
    return { files: [await savePdf(doc, safeName(file.name, "no-metadata"), ctx)], metadata: { stripped: true } };
  }

  const report = await inspectStructure(doc, ctx);

  if (mode === "size-analyzer") {
    const bytes = await readBytes(file, ctx);
    const size = await analyzeSize(doc, bytes, ctx);
    const largest = size.largestImages.map((i) => `| ${i.name} | ${humanBytes(i.size)} |`).join("\n");
    return {
      text: `${formatSizeTable(size)}\n\n### Largest images\n\n| XObject | Size |\n| --- | --- |\n${largest || "| none | - |"}`,
      json: size,
      metadata: { totalBytes: size.total },
    };
  }
  if (mode === "attachments") {
    const attachments = await extractAttachments(doc, ctx);
    // An empty list is a real result. json: [] lets the JSON export offer it.
    if (!attachments.length) return { text: "No embedded file attachments were found.", json: [], metadata: { attachments: 0 } };
    const files = attachments.length === 1
      ? attachments
      : [{ name: "attachments.zip", blob: await zipBlobs(attachments, ctx) }];
    return { text: attachments.map((a, i) => `${i + 1}. ${a.name} (${a.blob.size} bytes)`).join("\n"), files, metadata: { attachments: attachments.length } };
  }
  if (mode === "page-counter") {
    return { text: `Pages: ${report.pages}`, json: { pages: report.pages }, metadata: { pages: report.pages } };
  }
  if (mode === "page-dimensions") {
    return { json: report.pageSizes, metadata: { pages: report.pages } };
  }
  if (mode === "version") {
    return {
      text: Object.entries({ version: report.version, encrypted: report.encrypted, linearized: report.linearized, tagged: report.tagged }).map(([k, v]) => `${k}: ${v}`).join("\n"),
      json: { version: report.version, encrypted: report.encrypted, linearized: report.linearized, tagged: report.tagged },
    };
  }
  if (mode === "fonts") {
    return { text: report.fonts.join("\n") || "No fonts found.", json: report.fonts, metadata: { fonts: report.fonts.length } };
  }
  if (mode === "color-space") {
    return { text: report.colorSpaces.join("\n") || "No colour spaces declared.", json: report.colorSpaces, metadata: { images: report.images } };
  }

  // Default: PDF Metadata view and edit.
  const edits = o.edits;
  let changed = false;
  if (edits && typeof edits === "object") {
    const e = edits as Record<string, string>;
    if (e.title !== undefined) { doc.setTitle(stringOpt(e, "title")); changed = true; }
    if (e.author !== undefined) { doc.setAuthor(stringOpt(e, "author")); changed = true; }
    if (e.subject !== undefined) { doc.setSubject(stringOpt(e, "subject")); changed = true; }
    if (e.keywords !== undefined) { doc.setKeywords(e.keywords.split(/[,\s]+/).filter(Boolean)); changed = true; }
    if (e.creator !== undefined) { doc.setCreator(stringOpt(e, "creator")); changed = true; }
  }
  return {
    json: report,
    text: Object.entries(report.metadata).map(([k, v]) => `${k}: ${v}`).join("\n") || "No document info dictionary.",
    files: changed ? [await savePdf(doc, file.name, ctx)] : undefined,
    metadata: { pages: report.pages, version: report.version },
  };
};
export default impl;
