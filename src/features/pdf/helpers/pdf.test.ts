import { describe, expect, it } from "vitest";
import { parsePageRanges } from "./pdf";
import { asciiSafe, parseColor, textWidth } from "./stamp";

describe("PDF page ranges", () => {
  it("expands ranges, lists, open ends and named sets", () => {
    expect(parsePageRanges("1-3,5", 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRanges("2-", 5)).toEqual([1, 2, 3, 4]);
    expect(parsePageRanges("odd", 6)).toEqual([0, 2, 4]);
    expect(parsePageRanges("even", 6)).toEqual([1, 3, 5]);
    expect(parsePageRanges("all", 3)).toEqual([0, 1, 2]);
    expect(parsePageRanges([1, 3], 5)).toEqual([0, 2]);
  });

  it("rejects invalid ranges", () => {
    expect(() => parsePageRanges("nope", 3)).toThrow(/Invalid page range/);
    expect(parsePageRanges("9", 3)).toEqual([]);
  });
});

describe("stamp helpers", () => {
  it("parses hex colours", () => {
    expect(parseColor("#ff0000")).toEqual([1, 0, 0]);
    expect(parseColor("#0f0")).toEqual([0, 1, 0]);
    expect(parseColor("not-a-colour", [0.5, 0.5, 0.5])).toEqual([0.5, 0.5, 0.5]);
  });

  it("keeps only characters the standard fonts can draw", () => {
    expect(asciiSafe("Hello — 世界")).toBe("Hello ? ??");
  });
});
