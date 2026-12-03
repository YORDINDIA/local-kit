import alias_0 from "./ean-barcode";
import alias_1 from "./upc-barcode";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "ean13": alias_0,
  "upca": alias_1,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["format"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool } from "./helpers/core";

import { renderBarcode, ean13CheckDigit, upcACheckDigit } from "./helpers/qr";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  let value = str(o, "value", "HELLO-123");
  let bcid = "code128";
  const requested = str(o, "symbology", "");
  if (requested) bcid = requested;
  if (bcid === "ean13") value = value.replace(/\D/gu, "").slice(0, 12) + ean13CheckDigit(value.replace(/\D/gu, "").slice(0, 12));
  if (bcid === "upca") value = value.replace(/\D/gu, "").slice(0, 11) + upcACheckDigit(value.replace(/\D/gu, "").slice(0, 11));
  if (bcid === "ean8") value = value.replace(/\D/gu, "").slice(0, 8);
  const blob = await renderBarcode({ bcid, text: value, scale: num(o, "scale", 3), height: num(o, "height", 12), includeText: bool(o, "includeText", true) });
  return { text: value, files: [{ name: `${bcid}-${value}.png`, blob }], preview: { kind: "image", data: URL.createObjectURL(blob), mime: "image/png", caption: bcid }, metadata: { symbology: bcid, value } };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
