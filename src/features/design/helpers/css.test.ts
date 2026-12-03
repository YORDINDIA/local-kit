import { describe, expect, it } from "vitest";
import { blobCss, boxShadow, fluidClamp, noiseSvg, optimizeSvg, patternCss } from "./css";

describe("CSS generators", () => {
  it("builds a fluid clamp between two viewport widths", () => {
    const result = fluidClamp(16, 36, 360, 1200);
    expect(result.clamp).toContain("clamp(");
    expect(result.clamp).toContain("100vw");
    expect(result.minPx).toBe(16);
    const slope = (36 - 16) / (1200 - 360);
    expect(result.calc).toContain(slope.toFixed(5));
  });

  it("rejects inverted clamp bounds", () => {
    expect(() => fluidClamp(36, 16, 360, 1200)).toThrow(/maximum size/);
    expect(() => fluidClamp(16, 36, 1200, 360)).toThrow(/maximum viewport/);
  });

  it("generates layered shadows and patterns", () => {
    expect(boxShadow([{ x: 0, y: 8, blur: 16, color: "#000" }])).toContain("0px 8px 16px");
    expect(patternCss("dots", ["#111", "#eee"], 20)).toContain("radial-gradient");
    expect(blobCss(7, 8)).toContain("border-radius");
    expect(noiseSvg({ seed: 3 })).toContain("feTurbulence");
  });

  it("minifies SVG and removes editor metadata", () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><!-- note --><metadata>x</metadata><rect   width="10" height="10"/></svg>`;
    const result = optimizeSvg(svg);
    expect(result.svg).not.toContain("<!--");
    expect(result.svg).not.toContain("metadata");
    expect(result.optimizedBytes).toBeLessThan(result.originalBytes);
  });
});
