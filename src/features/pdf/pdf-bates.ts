import type { ToolImplementation } from "../../core/types";
import { loadPdf, parseOptions, readBytes, requireFiles, savePdf, safeName } from "./helpers/pdf";
import { drawBates } from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const doc = await loadPdf(await readBytes(file, ctx));
  await drawBates(doc, parseOptions(input), ctx);
  return { files: [await savePdf(doc, safeName(file.name, "bates"), ctx)], metadata: { pages: doc.getPageCount() } };
};
export default impl;
