import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str } from "../utilities/helpers/core";
import { docOptions, buildBusinessPdf, type LineItem } from "./helpers/pdf";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const hours = num(o, "hours", 10);
  const rate = num(o, "rate", 75);
  const items: LineItem[] = [{ description: str(o, "description", "Professional services"), quantity: hours, rate, taxPercent: num(o, "taxRate", 0) }];
  const options = docOptions({ ...o, items }, "Invoice", true);
  ctx.onProgress?.(0.5, "Laying out PDF");
  const blob = await buildBusinessPdf(options);
  ctx.onProgress?.(1, "PDF ready");
  const url = URL.createObjectURL(blob);
  return { files: [{ name: "invoice-hours.pdf", blob }], preview: { kind: "pdf", data: url, mime: "application/pdf", caption: "Invoice" }, json: { title: "Invoice", reference: options.reference, items: options.items.length, total: options.showPrices ? undefined : undefined, bytes: blob.size } };
});
export default impl;
