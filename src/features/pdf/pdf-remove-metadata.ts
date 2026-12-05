import { PDFName } from "@cantoo/pdf-lib";
import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles, savePdf, safeName } from "./helpers/pdf";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const doc = await loadPdf(await readBytes(file, ctx));
  doc.setTitle("");
  doc.setAuthor("");
  doc.setSubject("");
  doc.setKeywords([]);
  doc.setCreator("");
  doc.setProducer("");
  doc.setCreationDate(new Date(0));
  doc.setModificationDate(new Date(0));
  // Strip XMP packet from the catalog when present.
  if (doc.catalog.lookup(PDFName.of("Metadata"))) doc.catalog.delete(PDFName.of("Metadata"));
  const saved = await savePdf(doc, safeName(file.name, "no-metadata"), ctx);
  return {
    files: [saved],
    metadata: { stripped: true },
    notice: "Document info fields and the XMP metadata stream are removed. Embedded file metadata inside page content cannot be stripped.",
  };
};
export default impl;
