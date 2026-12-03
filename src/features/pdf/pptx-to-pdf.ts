import type { ToolImplementation } from "../../core/types";
import { numberOpt, parseOptions, readBytes, requireFiles } from "./helpers/pdf";
import { buildTextPdf, pptxLines } from "./helpers/generate";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const lines = pptxLines(await readBytes(file, ctx), numberOpt(o, "fontSize", 14));
  const blob = await buildTextPdf(lines, { fontSize: numberOpt(o, "fontSize", 14) }, ctx);
  return {
    files: [{ name: `${file.name.replace(/\.pptx$/i, "")}.pdf`, blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { lines: lines.length },
    notice: "Slide text is placed one slide per section. Shapes, images and themes are not rendered.",
  };
};
export default impl;
