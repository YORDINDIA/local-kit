// Canonical impl for annotations, signatures and page stamps.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { loadPdf, numberOpt, parseOptions, readBytes, requireFiles, savePdf, safeName, stringOpt } from "./helpers/pdf";
import {
  applyMarks, drawBates, drawDateStamp, drawHeaderFooter, drawPageNumbers,
  drawSignature, drawWatermark, parseMarks,
} from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "annotate");
  const doc = await loadPdf(await readBytes(file, ctx));
  let suffix = "annotated";

  switch (mode) {
    case "sign": {
      const name = stringOpt(o, "name", "").trim();
      if (!name) throw new Error("Type a signature name.");
      await drawSignature(doc, Math.max(0, Math.min(doc.getPageCount() - 1, numberOpt(o, "page", 1) - 1)), numberOpt(o, "x", 60), numberOpt(o, "y", 80), name, ctx);
      suffix = "signed";
      break;
    }
    case "watermark": await drawWatermark(doc, o, ctx); suffix = "watermarked"; break;
    case "page-numbers": await drawPageNumbers(doc, o, ctx); suffix = "numbered"; break;
    case "header-footer": await drawHeaderFooter(doc, { ...o, fileName: file.name }, ctx); suffix = "headed"; break;
    case "add-date": await drawDateStamp(doc, o, ctx); suffix = "dated"; break;
    case "bates": await drawBates(doc, o, ctx); suffix = "bates"; break;
    case "annotate":
    default: {
      const marks = parseMarks(o);
      const note = stringOpt(o, "text", "").trim();
      if (!marks.length && note) {
        marks.push({ type: "note", page: 1, x: numberOpt(o, "x", 60), y: numberOpt(o, "y", 80), width: 200, height: 20, text: note });
      }
      if (!marks.length) throw new Error("No annotations were provided. Add at least one highlight, underline, note or ink mark.");
      await applyMarks(doc, marks, ctx);
      break;
    }
  }
  return {
    files: [await savePdf(doc, safeName(file.name, suffix), ctx)],
    metadata: { pages: doc.getPageCount(), mode },
    notice: mode === "sign" ? "This is a drawn visual signature, not a cryptographic digital signature." : undefined,
  };
};
export default impl;
