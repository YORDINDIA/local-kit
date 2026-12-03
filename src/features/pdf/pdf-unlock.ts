// PDF protection tools with honest capability reporting.
//
// pdf-lib 1.17.1 can read with ignoreEncryption but cannot write an encrypted
// PDF and cannot decrypt content streams. pdfjs-dist can open with a password.
// Therefore:
//   - Unlock: verify the empty password with pdfjs, then rebuild the document
//     from rendered pages. Restrictions and the old encryption are gone, but
//     the text layer is lost.
//   - Protect / change-password / restrict: throw a specific unsupported error.

import { PDFDocument } from "pdf-lib";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { PdfProtectedError, PdfUnsupportedError, parseOptions, readBytes, requireFiles, safeName, stringOpt } from "./helpers/pdf";
import { destroy, openPdf, renderPages } from "./helpers/pdfjs";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "unlock");
  const bytes = await readBytes(file, ctx);

  if (mode !== "unlock") {
    throw new PdfUnsupportedError(
      mode === "protect"
        ? "Encrypting a PDF with AES-256 is not available in this browser build. pdf-lib has no write-side encryption. Use a desktop PDF tool."
        : mode === "change-password"
          ? "Changing a PDF password requires decrypting and re-encrypting the document. This browser build cannot write PDF encryption. Use a desktop PDF tool."
          : "Setting PDF permission flags requires an encrypted security handler. This browser build cannot write PDF encryption. Use a desktop PDF tool.",
    );
  }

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
