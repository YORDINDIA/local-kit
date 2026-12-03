import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  const rows = report.colorSpaces.map((cs) => `| ${cs} |`).join("\n");
  return {
    text: `| Colour space |\n| --- |\n${rows || "| none declared |"}`,
    json: { colorSpaces: report.colorSpaces, images: report.images, annotations: report.annotations },
    metadata: { colorSpaces: report.colorSpaces.length, images: report.images },
  };
};
export default impl;
