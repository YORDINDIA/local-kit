import type { ToolImplementation } from "../../core/types";
import { loadPdf, parseOptions, readBytes, requireFiles, savePdf, safeName, stringOpt } from "./helpers/pdf";
import { drawHeaderFooter } from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const o = { ...parseOptions(input), fileName: file.name };
  const doc = await loadPdf(await readBytes(file, ctx));
  await drawHeaderFooter(doc, o, ctx);
  return { files: [await savePdf(doc, safeName(file.name, "headed"), ctx)], metadata: { pages: doc.getPageCount() } };
};
export default impl;
