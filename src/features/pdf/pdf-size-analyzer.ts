import type { ToolImplementation } from "../../core/types";
import { humanBytes, loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { analyzeSize, formatSizeTable } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const doc = await loadPdf(bytes);
  const report = await analyzeSize(doc, bytes, ctx);
  const table = formatSizeTable(report);
  const largest = report.largestImages.map((i) => `| ${i.name} | ${humanBytes(i.size)} |`).join("\n");
  return {
    text: `${table}\n\n### Largest images\n\n| XObject | Size |\n| --- | --- |\n${largest || "| none | - |"}`,
    json: report,
    metadata: { totalBytes: report.total, images: report.largestImages.length },
  };
};
export default impl;
