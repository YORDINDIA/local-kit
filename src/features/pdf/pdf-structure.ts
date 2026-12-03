import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  return { json: report, metadata: { pages: report.pages, fonts: report.fonts.length, annotations: report.annotations } };
};
export default impl;
