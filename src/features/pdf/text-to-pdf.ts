// Canonical impl for text, Markdown, DOCX, PPTX and HTML to PDF.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { numberOpt, parseOptions, readBytes, requireFiles, stringOpt } from "./helpers/pdf";
import { buildTextPdf, docxLines, htmlLines, markdownLines, plainTextLines, pptxLines } from "./helpers/generate";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = parseOptions(input);
  const source = stringOpt(o, "source", "text");
  const size = numberOpt(o, "fontSize", 12);
  let lines;
  let name = "document.pdf";
  let notice: string | undefined;

  if (source === "docx" || source === "pptx") {
    const file = requireFiles(input)[0];
    lines = source === "docx" ? docxLines(await readBytes(file, ctx), size) : pptxLines(await readBytes(file, ctx), size + 2);
    name = `${file.name.replace(/\.(docx|pptx)$/i, "")}.pdf`;
    notice = source === "docx"
      ? "Paragraph text and heading levels are preserved. Tables, images and columns become reading order."
      : "Slide text is placed one slide per section. Shapes and themes are not rendered.";
  } else if (source === "html") {
    const raw = input.text ?? "";
    if (!raw.trim()) throw new Error("Paste some HTML first.");
    lines = htmlLines(raw, size);
    notice = "Scripts, iframes and external resources are removed. Only text and basic structure are printed.";
  } else if (source === "markdown") {
    const md = input.text ?? "";
    if (!md.trim()) throw new Error("Type some Markdown first.");
    lines = markdownLines(md, size);
    name = "markdown.pdf";
  } else {
    const text = input.text ?? "";
    if (!text.trim()) throw new Error("Type some text first.");
    lines = plainTextLines(text, size);
  }

  const blob = await buildTextPdf(lines, { fontSize: size, margin: numberOpt(o, "margin", 56) }, ctx);
  return {
    files: [{ name, blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { source, lines: lines.length },
    notice,
  };
};
export default impl;
