import { describe, expect, it } from "vitest";
import { clampByte, clampUnit, parseFormat, parseNumber, simplifyRatio } from "./canvas";
import { applyEffectToPixels } from "./effects";

function pixels(values: number[]): Uint8ClampedArray {
  return new Uint8ClampedArray(values);
}

describe("canvas pipeline helpers", () => {
  it("clamps values", () => {
    expect(clampByte(-4)).toBe(0);
    expect(clampByte(300)).toBe(255);
    expect(clampUnit(1.5)).toBe(1);
  });

  it("parses numbers and formats with honest fallbacks", () => {
    expect(parseNumber("50%", 5, 0, 100)).toBe(50);
    expect(parseNumber("nope", 5)).toBe(5);
    expect(parseFormat("jpg", "png")).toBe("jpeg");
    expect(parseFormat("image/webp", "png")).toBe("webp");
    expect(parseFormat("bogus", "png")).toBe("png");
  });

  it("simplifies aspect ratios", () => {
    expect(simplifyRatio(1920, 1080)).toBe("16:9");
    expect(simplifyRatio(800, 600)).toBe("4:3");
  });
});

describe("pixel effects", () => {
  it("inverts RGB and keeps alpha", () => {
    const data = pixels([10, 20, 30, 255]);
    applyEffectToPixels(data, 1, 1, "invert");
    expect(Array.from(data)).toEqual([245, 235, 225, 255]);
  });

  it("produces pure black and white at a threshold", () => {
    const data = pixels([250, 250, 250, 255, 10, 10, 10, 255]);
    applyEffectToPixels(data, 2, 1, "threshold", { threshold: 128 });
    expect(data[0]).toBe(255);
    expect(data[4]).toBe(0);
  });

  it("quantises levels in posterize", () => {
    const data = pixels([200, 100, 50, 255]);
    applyEffectToPixels(data, 1, 1, "posterize", { levels: 4 });
    expect(Array.from(data).slice(0, 3)).toEqual([170, 85, 85]);
  });

  it("maps a colour-blind type with a real matrix", () => {
    const data = pixels([255, 0, 0, 255]);
    applyEffectToPixels(data, 1, 1, "colorblind", { type: "protanopia" });
    expect(Array.from(data).slice(0, 3)).toEqual([145, 142, 0]);
  });

  it("rejects unknown effects", () => {
    expect(() => applyEffectToPixels(pixels([0, 0, 0, 255]), 1, 1, "not-an-effect")).toThrow(/Unknown effect/);
  });
});
