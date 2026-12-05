import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolImplementation, ToolResult } from "../../core/types";
import {
  loadPdf, numberOpt, parseOptions, readBytes, requireFiles, safeName, stringOpt,
} from "./helpers/pdf";
import { renderPages } from "./helpers/pdfjs";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const bytes = await readBytes(file, ctx);
  const mode = stringOpt(o, "mode", "structure");
  let blob: Blob;
  let notice: string | undefined;

  if (mode === "rasterize") {
    const rendered = await renderPages(bytes, {
      format: "jpeg",
      dpi: numberOpt(o, "dpi", 110),
      quality: numberOpt(o, "quality", 0.72),
    }, ctx);
    const out = await PDFDocument.create();
    for (let i = 0; i < rendered.length; i++) {
      const page = out.addPage();
      const image = await out.embedJpg(new Uint8Array(await rendered[i].blob.arrayBuffer()));
      page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
    }
    const saved = await out.save({ useObjectStreams: true });
    blob = new Blob([saved as BlobPart], { type: "application/pdf" });
    notice = "Raster compression removes the text layer, links and form fields. It cannot be undone.";
  } else {
    const doc = await loadPdf(bytes);
    const saved = await doc.save({ useObjectStreams: true, objectsPerTick: 200 });
    blob = new Blob([saved as BlobPart], { type: "application/pdf" });
    notice = "Structure-only compression removes object overhead. Large embedded images are unchanged; choose Raster compression to reduce them.";
  }
  return {
    files: [{ name: safeName(file.name, "compressed"), blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { originalBytes: bytes.length, outputBytes: blob.size, percent: Math.round((1 - blob.size / bytes.length) * 100), mode },
    notice,
  };
};
export default impl;
