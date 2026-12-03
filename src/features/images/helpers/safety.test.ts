import { describe, expect, it } from "vitest";
import { sanitizeSvg, svgDimensions } from "./svg";
import { stripJpegMetadata, stripPngMetadata } from "./metadata";

describe("SVG safety", () => {
  it("removes scripts, event handlers, external URLs and DOCTYPE", () => {
    const input = `<!DOCTYPE svg [<!ENTITY x "boom">]><svg xmlns="http://www.w3.org/2000/svg" width="100" height="50" onload="alert(1)"><script>alert(2)</script><image href="https://example.com/a.png"/><rect width="100" height="50"/></svg>`;
    const { svg, report } = sanitizeSvg(input);
    expect(report.valid).toBe(true);
    expect(svg).not.toMatch(/<script|onload|DOCTYPE|https:\/\/example\.com/i);
    expect(svg).toContain("<rect");
    expect(report.removed.length).toBeGreaterThanOrEqual(4);
  });

  it("rejects a document without an svg root", () => {
    expect(sanitizeSvg("<div>hello</div>").report.valid).toBe(false);
  });

  it("reads intrinsic dimensions and viewBox", () => {
    expect(svgDimensions('<svg width="320" height="160"></svg>')).toEqual({ width: 320, height: 160 });
    expect(svgDimensions('<svg viewBox="0 0 24 36"></svg>')).toEqual({ width: 24, height: 36 });
  });
});

describe("lossless metadata removal", () => {
  it("removes a JPEG APP1 EXIF segment without touching pixel data", () => {
    const exif = new TextEncoder().encode("Exif\0\0AAAA");
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, exif.length + 2, ...exif, 0xff, 0xd9]);
    const stripped = stripJpegMetadata(jpeg);
    expect(stripped).not.toBeNull();
    expect(Array.from(stripped!)).toEqual([0xff, 0xd8, 0xff, 0xd9]);
  });

  it("removes PNG text chunks but keeps IHDR, IDAT and IEND", () => {
    const chunk = (type: string, data: number[]) => {
      const bytes = new Uint8Array(12 + data.length);
      const view = new DataView(bytes.buffer);
      view.setUint32(0, data.length);
      for (let i = 0; i < 4; i++) bytes[4 + i] = type.charCodeAt(i);
      bytes.set(data, 8);
      return bytes;
    };
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    const ihdr = chunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
    const text = chunk("tEXt", [65, 0, 66]);
    const idat = chunk("IDAT", [1, 2, 3]);
    const iend = chunk("IEND", []);
    const png = new Uint8Array([...signature, ...ihdr, ...text, ...idat, ...iend]);
    const stripped = stripPngMetadata(png);
    expect(stripped).not.toBeNull();
    const textString = new TextDecoder().decode(stripped!);
    expect(textString).not.toContain("tEXt");
    expect(textString).toContain("IHDR");
    expect(textString).toContain("IDAT");
    expect(textString).toContain("IEND");
  });
});
