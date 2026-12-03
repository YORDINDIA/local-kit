import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  const sizes = report.pageSizes.map((p) => `${p.width} x ${p.height} pt (${p.rotation}°)`);
  const common = new Map<string, number>();
  for (const s of sizes) common.set(s, (common.get(s) ?? 0) + 1);
  return {
    text: `Pages: ${report.pages}\n\n${[...common].map(([s, n]) => `${s}: ${n} page(s)`).join("\n")}`,
    json: { pages: report.pages, sizes: [...common].map(([size, count]) => ({ size, count })) },
    metadata: { pages: report.pages },
  };
};
export default impl;
