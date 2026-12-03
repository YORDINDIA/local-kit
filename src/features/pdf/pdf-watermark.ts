import type { ToolImplementation } from "../../core/types";
import { loadPdf, parseOptions, readBytes, requireFiles, savePdf, safeName } from "./helpers/pdf";
import { drawWatermark } from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const doc = await loadPdf(await readBytes(file, ctx));
  await drawWatermark(doc, o, ctx);
  return {
    files: [await savePdf(doc, safeName(file.name, "watermarked"), ctx)],
    metadata: { pages: doc.getPageCount() },
  };
};
export default impl;
