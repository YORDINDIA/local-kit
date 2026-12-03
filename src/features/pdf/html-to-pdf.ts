import type { ToolImplementation } from "../../core/types";
import { numberOpt, parseOptions } from "./helpers/pdf";
import { buildTextPdf, htmlLines } from "./helpers/generate";

const impl: ToolImplementation = async (input, ctx) => {
  const raw = input.text ?? "";
  if (!raw.trim()) throw new Error("Paste some HTML first.");
  const o = parseOptions(input);
  const blob = await buildTextPdf(htmlLines(raw, numberOpt(o, "fontSize", 12)), {
    fontSize: numberOpt(o, "fontSize", 12),
    margin: numberOpt(o, "margin", 56),
    color: o.color,
  }, ctx);
  return {
    files: [{ name: "page.pdf", blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { characters: raw.length },
    notice: "Scripts, iframes and external resources are removed. Only text and basic structure are printed; full CSS layout is not rendered.",
  };
};
export default impl;
