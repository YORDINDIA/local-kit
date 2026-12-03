import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool } from "./helpers/core";

import { renderQr, vcardPayload } from "./helpers/qr";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const fields: Record<string, string> = {};
  for (const key of ["name", "organization", "title", "phone", "email", "url", "address"]) fields[key] = str(o, key, "");
  const payload = vcardPayload(fields);
  const format = str(o, "format", "png");
  const rendered = await renderQr({ text: payload, size: num(o, "size", 512), format: format === "svg" ? "svg" : "png" });
  return { text: payload, files: [{ name: `contact.${format === "svg" ? "svg" : "png"}`, blob: rendered.blob }], html: format === "svg" ? rendered.text : undefined, preview: { kind: "image", data: URL.createObjectURL(rendered.blob), mime: rendered.mime, caption: "vCard QR code" }, metadata: { name: fields.name, format } };
});
export default impl;
