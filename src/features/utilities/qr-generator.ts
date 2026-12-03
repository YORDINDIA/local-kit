import alias_0 from "./wifi-qr";
import alias_1 from "./vcard-qr";
import alias_2 from "./qr-scanner";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "wifi-qr": alias_0,
  "vcard-qr": alias_1,
  "qr-scanner": alias_2,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["kind"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool } from "./helpers/core";

import { renderQr } from "./helpers/qr";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const text = input.text?.trim() || str(o, "text", "");
  const mode = str(o, "mode", "text");
  let payload = text;
  if (mode === "wifi") {
    const escape = (value: string) => value.replace(/([\\;,":])/gu, "\\$1");
    payload = `WIFI:T:${escape(str(o, "encryption", "WPA"))};S:${escape(str(o, "ssid", ""))};P:${escape(str(o, "password", ""))};H:${bool(o, "hidden") ? "true" : "false"};;`;
  } else if (mode === "vcard") {
    const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${str(o, "name", "")}`, `ORG:${str(o, "organization", "")}`, `TEL:${str(o, "phone", "")}`, `EMAIL:${str(o, "email", "")}`, `URL:${str(o, "url", "")}`, "END:VCARD"];
    payload = lines.filter((line) => !line.endsWith(":")).join("\r\n");
  }
  const format = str(o, "format", "png") as "png" | "svg" | "dataurl";
  const rendered = await renderQr({ text: payload, format: format === "svg" ? "svg" : "png", size: num(o, "size", 512), errorCorrection: str(o, "errorCorrection", "M") as "M" });
  ctx.onProgress?.(1, "QR generated");
  return { text: payload, files: [{ name: `qr-code.${format === "svg" ? "svg" : "png"}`, blob: rendered.blob }], html: format === "svg" ? rendered.text : undefined, preview: { kind: "image", data: URL.createObjectURL(rendered.blob), mime: rendered.mime, caption: `${format.toUpperCase()} QR code` }, metadata: { format, mode, payloadLength: payload.length } };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
