import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool } from "./helpers/core";

import { renderQr, wifiPayload } from "./helpers/qr";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const payload = wifiPayload(str(o, "ssid", ""), str(o, "password", ""), str(o, "encryption", "WPA"), bool(o, "hidden"));
  const rendered = await renderQr({ text: payload, size: num(o, "size", 512) });
  // Same payload as SVG. It is carried in html, as qr-generator does, so the SVG export is a real .svg file.
  const svg = await renderQr({ text: payload, format: "svg", errorCorrection: "M" });
  return { text: payload, html: svg.text, files: [{ name: "wifi-qr.png", blob: rendered.blob }], preview: { kind: "image", data: URL.createObjectURL(rendered.blob), mime: "image/png", caption: "Wi-Fi QR code" }, metadata: { ssid: str(o, "ssid", ""), encryption: str(o, "encryption", "WPA") } };
});
export default impl;
