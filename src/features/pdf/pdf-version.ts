import type { ToolImplementation } from "../../core/types";
import { loadPdf, readBytes, requireFiles } from "./helpers/pdf";
import { inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const doc = await loadPdf(bytes);
  const report = await inspectStructure(doc, ctx);
  const json = {
    version: report.version,
    encrypted: report.encrypted,
    linearized: report.linearized,
    tagged: report.tagged,
    pages: report.pages,
    attachments: report.attachments.length,
  };
  return {
    text: Object.entries(json).map(([k, v]) => `${k}: ${v}`).join("\n"),
    json,
    metadata: { version: report.version, encrypted: report.encrypted },
  };
};
export default impl;
