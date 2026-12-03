import type { ToolImplementation, ToolResult } from "../../core/types";
import { loadPdf, readBytes, requireFiles, zipBlobs } from "./helpers/pdf";
import { extractAttachments, inspectStructure } from "./helpers/inspect";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const doc = await loadPdf(await readBytes(requireFiles(input)[0], ctx));
  const report = await inspectStructure(doc, ctx);
  const attachments = await extractAttachments(doc, ctx);
  if (!attachments.length) {
    return { text: "No embedded file attachments were found.", metadata: { attachments: 0 } };
  }
  const files = attachments.length === 1
    ? attachments
    : [{ name: "attachments.zip", blob: await zipBlobs(attachments, ctx) }];
  return {
    text: attachments.map((a, i) => `${i + 1}. ${a.name} (${a.blob.size} bytes)`).join("\n"),
    json: report.attachments,
    files,
    metadata: { attachments: attachments.length },
  };
};
export default impl;
