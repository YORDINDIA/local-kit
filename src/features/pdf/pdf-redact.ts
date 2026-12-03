import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseOptions, readBytes, requireFiles, stringOpt } from "./helpers/pdf";
import { findTextRegions, parseRegions, redactPdf } from "./helpers/redact";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const bytes = await readBytes(file, ctx);
  let regions = parseRegions(o.regions ?? o.redactions);
  const mode = stringOpt(o, "mode", "draw");
  if (mode === "search" || stringOpt(o, "find")) {
    const terms = stringOpt(o, "find").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (!terms.length) throw new Error("Enter at least one term to find and redact.");
    regions = [...regions, ...await findTextRegions(bytes, terms, ctx)];
  }
  const result = await redactPdf(bytes, file.name, regions, ctx, Number(o.dpi) || 150);
  return {
    files: [{ name: file.name.replace(/\.pdf$/i, "") + "-redacted.pdf", blob: result.blob }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { regions: result.regions, pages: result.pages },
    notice: "Redacted pages are rasterized. The original text layer is discarded so removed content cannot be recovered from the output.",
  };
};
export default impl;
