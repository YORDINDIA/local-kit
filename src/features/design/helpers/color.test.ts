import { describe, expect, it } from "vitest";
import {
  contrastRatio, harmonyPalette, hexToRgb, hsvToRgb, oklchToRgb, rgbToHex,
  rgbToHsl, rgbToHsv, rgbToOklch, simulateColor, wcag,
} from "./color";

describe("colour conversion", () => {
  it("round-trips hex, HSL, HSV and OKLCH", () => {
    expect(rgbToHex(hexToRgb("#3366cc")!)).toBe("#3366cc");
    expect(hexToRgb("#abc")!.r).toBe(170);
    const rgb = { r: 51, g: 102, b: 204 };
    const hsl = rgbToHsl(rgb);
    expect(hexToRgb(rgbToHex(hsvToRgb(rgbToHsv(rgb))))).toEqual(rgb);
    expect(hsl.h).toBeGreaterThan(215);
    const oklch = rgbToOklch(rgb);
    const back = oklchToRgb(oklch);
    expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(2);
  });

  it("computes WCAG ratios with known reference values", () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 1);
    expect(contrastRatio({ r: 255, g: 255, b: 255 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(1, 3);
    expect(wcag("#767676", "#ffffff").aaNormal).toBe(true);
    expect(wcag("#aaaaaa", "#ffffff").aaNormal).toBe(false);
  });

  it("builds harmonies and simulates colour blindness", () => {
    expect(harmonyPalette("#3366cc", "triadic", 6).length).toBe(6);
    const simulated = simulateColor("#ff0000", "deuteranopia");
    expect(simulated.r).toBeGreaterThan(simulated.b);
  });
});
