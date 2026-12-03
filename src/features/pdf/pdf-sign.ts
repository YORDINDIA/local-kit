import type { ToolImplementation } from "../../core/types";
import { loadPdf, numberOpt, parseOptions, readBytes, requireFiles, savePdf, safeName, stringOpt } from "./helpers/pdf";
import { drawSignature } from "./helpers/stamp";

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const name = stringOpt(o, "name", "").trim();
  if (!name) throw new Error("Type a signature name.");
  const doc = await loadPdf(await readBytes(file, ctx));
  await drawSignature(
    doc,
    Math.max(0, Math.min(doc.getPageCount() - 1, numberOpt(o, "page", 1) - 1)),
    numberOpt(o, "x", 60),
    numberOpt(o, "y", 80),
    name,
    ctx,
  );
  return {
    files: [await savePdf(doc, safeName(file.name, "signed"), ctx)],
    metadata: { name, page: numberOpt(o, "page", 1) },
    notice: "This is a drawn visual signature. It is not a cryptographic digital signature.",
  };
};
export default impl;
