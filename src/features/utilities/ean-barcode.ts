import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool } from "./helpers/core";

import { renderBarcode, ean13CheckDigit, upcACheckDigit } from "./helpers/qr";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  let value = str(o, "value", "400638133393");
  let bcid = "ean13";
  const requested = str(o, "symbology", "");
  if (requested) bcid = requested;
  if (bcid === "ean13") value = value.replace(/\D/gu, "").slice(0, 12) + ean13CheckDigit(value.replace(/\D/gu, "").slice(0, 12));
  if (bcid === "upca") value = value.replace(/\D/gu, "").slice(0, 11) + upcACheckDigit(value.replace(/\D/gu, "").slice(0, 11));
  if (bcid === "ean8") value = value.replace(/\D/gu, "").slice(0, 8);
  const blob = await renderBarcode({ bcid, text: value, scale: num(o, "scale", 3), height: num(o, "height", 12), includeText: bool(o, "includeText", true) });
  return { text: value, files: [{ name: `${bcid}-${value}.png`, blob }], preview: { kind: "image", data: URL.createObjectURL(blob), mime: "image/png", caption: bcid }, metadata: { symbology: bcid, value } };
});
export default impl;
