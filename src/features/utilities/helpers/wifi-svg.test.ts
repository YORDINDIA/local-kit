// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../../core/types";
import wifiQr from "../wifi-qr";
import { renderQr, wifiPayload } from "./qr";

// jsdom has no canvas, so the PNG branch returns a stub. The SVG branch runs for real.
vi.mock("./qr", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./qr")>();
  return {
    ...actual,
    renderQr: (options: Parameters<typeof actual.renderQr>[0]) => (options.format === "svg"
      ? actual.renderQr(options)
      : Promise.resolve({ blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }), mime: "image/png" })),
  };
});

Object.assign(URL, { createObjectURL: () => "blob:wifi-qr-test" });

describe("Wi-Fi QR SVG output", () => {
  it("starts with an svg tag, parses as XML, and has an svg root element", async () => {
    const payload = wifiPayload("Studio-WiFi", "example-pass-123", "WPA", false);
    const out = await renderQr({ text: payload, format: "svg", size: 512, errorCorrection: "M" });
    const svg = out.text ?? "";
    expect(svg.startsWith("<svg")).toBe(true);

    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(doc.getElementsByTagName("parsererror").length).toBe(0);
    expect(doc.documentElement.localName).toBe("svg");
    expect(doc.documentElement.namespaceURI).toBe("http://www.w3.org/2000/svg");
  });

  it("the wifi-qr implementation carries real SVG module path data next to the PNG", async () => {
    const password = "example-pass-123";
    const context = { signal: new AbortController().signal } as ToolRunContext;
    const result = await wifiQr(
      { text: "", locale: "en", options: { ssid: "Studio-WiFi", password, encryption: "WPA", hidden: false, size: 512 } },
      context,
    );
    expect(result.files?.map((file) => file.name)).toEqual(["wifi-qr.png"]);

    const svg = result.html ?? "";
    expect(svg.startsWith("<svg")).toBe(true);

    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(doc.getElementsByTagName("parsererror").length).toBe(0);
    expect(doc.documentElement.localName).toBe("svg");

    const modules = doc.getElementsByTagName("path");
    expect(modules.length).toBeGreaterThan(0);
    expect(modules[0].getAttribute("d")).toMatch(/^M/);

    // The password is encoded in the QR modules only. It must not appear as plain text.
    expect(svg).not.toContain(password);
  });
});
