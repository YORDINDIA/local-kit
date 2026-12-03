import type { ToolImplementation } from "../../core/types";
import { numberOpt, parseOptions, readBytes, requireFiles } from "./helpers/pdf";
import { buildTextPdf, docxLines } from "./helpers/generate";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const lines = docxLines(await readBytes(file, ctx), numberOpt(o, "fontSize", 12));
  if (!lines.length) throw new Error("No paragraphs were found in this DOCX.");
  const blob = await buildTextPdf(lines, { fontSize: numberOpt(o, "fontSize", 12) }, ctx);
  return {
    files: [{ name: `${file.name.replace(/\.docx$/i, "")}.pdf`, blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { paragraphs: lines.length },
    notice: "Paragraph text and heading levels are preserved. Tables, images and columns are flattened into reading order.",
  };
};
export default impl;
