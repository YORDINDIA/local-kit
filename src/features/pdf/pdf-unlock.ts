// PDF protection tools.
//
// Unlock: verify the empty password with pdf.js, then rebuild the document from
// rendered pages. Restrictions and the old encryption are gone, but the text
// layer is lost.
// Protect, change-password, restrict: real AES-256 encryption through
// @cantoo/pdf-lib. See helpers/encrypt.ts for the option keys.

import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { PdfInvalidError, PdfProtectedError, parseOptions, readBytes, requireFiles, safeName, stringOpt } from "./helpers/pdf";
import { encryptPdf, type PdfEncryptMode } from "./helpers/encrypt";
import { destroy, openPdf, renderPages } from "./helpers/pdfjs";

const ENCRYPT_SUFFIX: Record<PdfEncryptMode, string> = {
  protect: "protected",
  "change-password": "password-changed",
  restrict: "restricted",
};

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "unlock");
  const bytes = await readBytes(file, ctx);

  if (mode === "protect" || mode === "change-password" || mode === "restrict") {
    const result = await encryptPdf(mode, bytes, o);
    return {
      files: [{ name: safeName(file.name, ENCRYPT_SUFFIX[mode]), blob: new Blob([result.bytes as BlobPart], { type: "application/pdf" }) }],
      preview: { kind: "pdf", mime: "application/pdf" },
      metadata: result.metadata,
      notice: result.notice,
    };
  }
  if (mode !== "unlock") throw new PdfInvalidError("Unknown PDF protection mode.");

  // Verify the document opens with an empty password before attempting a rebuild.
  let probe;
  try { probe = await openPdf(bytes, ""); }
  catch (err) {
    if (err instanceof PdfProtectedError) {
      throw new PdfProtectedError("This PDF requires a password. Browser-side password removal is not available.");
    }
    throw err;
  }
  const wasEncrypted = Boolean((probe as unknown as { _pdfInfo?: { encrypted?: boolean } })._pdfInfo?.encrypted);
  await destroy(probe);

  const rendered = await renderPages(bytes, { format: "png", dpi: Number(o.dpi) || 150 }, ctx);
  const out = await PDFDocument.create();
  for (let i = 0; i < rendered.length; i++) {
    const page = out.addPage();
    const img = await out.embedPng(new Uint8Array(await rendered[i].blob.arrayBuffer()));
    page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  }
  const saved = await out.save({ useObjectStreams: true });
  return {
    files: [{ name: safeName(file.name, "unlocked"), blob: new Blob([saved as BlobPart], { type: "application/pdf" }) }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { pages: rendered.length, wasEncrypted },
    notice: "The output is rebuilt from rendered pages so restrictions and encryption are gone. Selectable text, links and form fields are not preserved.",
  };
};
export default impl;
