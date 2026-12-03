import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  const rows = report.fonts.map((f) => `| ${f} | ${/^[A-Z]/.test(f) ? "standard/base" : "embedded or subset"} |`).join("\n");
  return {
    text: `| Font | Likely source |\n| --- | --- |\n${rows || "| none found | - |"}`,
    json: report.fonts,
    metadata: { fonts: report.fonts.length },
    notice: "Font names come from the page resource dictionaries. Embedded-vs-substituted status is inferred from naming, not font stream analysis.",
  };
};
export default impl;
