import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str } from "../utilities/helpers/core";
import { docOptions, buildBusinessPdf, type LineItem } from "./helpers/pdf";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const options = docOptions(o, "Receipt", true);
  ctx.onProgress?.(0.5, "Laying out PDF");
  const blob = await buildBusinessPdf(options);
  ctx.onProgress?.(1, "PDF ready");
  const url = URL.createObjectURL(blob);
  return { files: [{ name: "receipt-generator.pdf", blob }], preview: { kind: "pdf", data: url, mime: "application/pdf", caption: "Receipt" }, json: { title: "Receipt", reference: options.reference, items: options.items.length, total: options.showPrices ? undefined : undefined, bytes: blob.size } };
});
export default impl;
