// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { TOOL_BY_ID } from "../../src/core/registry";
import textToPdf from "../../src/features/pdf/text-to-pdf";

// DOCX and PPTX parsing uses DOMParser, so this file runs under jsdom.
const ctx = { signal: new AbortController().signal, onProgress: () => {} };

function docxFile(): File {
  const xml = '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello from DOCX</w:t></w:r></w:p></w:body></w:document>';
  return new File([zipSync({ "word/document.xml": strToU8(xml) })], "letter.docx");
}

function pptxFile(): File {
  const xml = '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:t>Slide title text</a:t></p:sld>';
  return new File([zipSync({ "ppt/slides/slide1.xml": strToU8(xml) })], "deck.pptx");
}

async function pdfHeader(blob: Blob): Promise<string> {
  return Buffer.from(await blob.arrayBuffer()).subarray(0, 4).toString("latin1");
}

describe("Docx and pptx to PDF with file input", () => {
  it("docx-to-pdf turns the uploaded DOCX into a PDF", async () => {
    const spec = TOOL_BY_ID.get("docx-to-pdf")!;
    const res = await textToPdf({ files: [docxFile()], options: { ...(spec.preset ?? {}) } }, ctx);
    expect(res.files![0].name).toBe("letter.pdf");
    expect(await pdfHeader(res.files![0].blob)).toBe("%PDF");
  });

  it("pptx-to-pdf turns the uploaded PPTX into a PDF", async () => {
    const spec = TOOL_BY_ID.get("pptx-to-pdf")!;
    const res = await textToPdf({ files: [pptxFile()], options: { ...(spec.preset ?? {}) } }, ctx);
    expect(res.files![0].name).toBe("deck.pdf");
    expect(await pdfHeader(res.files![0].blob)).toBe("%PDF");
  });
});

