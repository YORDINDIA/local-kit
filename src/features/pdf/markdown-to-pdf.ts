import type { ToolImplementation } from "../../core/types";
import { numberOpt, parseOptions } from "./helpers/pdf";
import { buildTextPdf, markdownLines } from "./helpers/generate";

const impl: ToolImplementation = async (input, ctx) => {
  const md = input.text ?? "";
  if (!md.trim()) throw new Error("Type some Markdown first.");
  const o = parseOptions(input);
  const blob = await buildTextPdf(markdownLines(md, numberOpt(o, "fontSize", 12)), {
    fontSize: numberOpt(o, "fontSize", 12),
    margin: numberOpt(o, "margin", 56),
    color: o.color,
  }, ctx);
  return {
    files: [{ name: "document.pdf", blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { characters: md.length },
    notice: "Markdown is converted to selectable text with basic heading and list styling. Code blocks are plain text.",
  };
};
export default impl;
