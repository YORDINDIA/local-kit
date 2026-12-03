import alias_0 from "./receipt-generator";
import alias_1 from "./quote-generator";
import alias_2 from "./bill-generator";
import alias_3 from "./expense-report";
import alias_4 from "./packing-slip";
import alias_5 from "./invoice-hours";
import alias_6 from "./purchase-order";
import alias_7 from "./proforma-invoice";
import alias_8 from "./credit-note";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "receipt-generator": alias_0,
  "quote-generator": alias_1,
  "bill-generator": alias_2,
  "expense-report": alias_3,
  "packing-slip": alias_4,
  "invoice-hours": alias_5,
  "purchase-order": alias_6,
  "proforma-invoice": alias_7,
  "credit-note": alias_8,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["kind"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str } from "../utilities/helpers/core";
import { docOptions, buildBusinessPdf, type LineItem } from "./helpers/pdf";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const options = docOptions(o, "Invoice", true);
  ctx.onProgress?.(0.5, "Laying out PDF");
  const blob = await buildBusinessPdf(options);
  ctx.onProgress?.(1, "PDF ready");
  const url = URL.createObjectURL(blob);
  return { files: [{ name: "invoice-generator.pdf", blob }], preview: { kind: "pdf", data: url, mime: "application/pdf", caption: "Invoice" }, json: { title: "Invoice", reference: options.reference, items: options.items.length, total: options.showPrices ? undefined : undefined, bytes: blob.size } };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
