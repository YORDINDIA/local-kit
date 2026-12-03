import { describe, expect, it } from "vitest";
import { convert, convertTemperature, length, bytes } from "./units";
import { amortization, cagr, compound, sip } from "./finance";
import { numberToWords, toRoman, fromRoman, toBase, fromBase, amountInWords } from "./words";
import { isoWeek, parseDuration, workingDays, relativeTime } from "./dates";
import { ean13CheckDigit, upcACheckDigit, wifiPayload, vcardPayload } from "./qr";
import { fancy, hashtags, splitThread, toHashtag } from "../../social/helpers/text";
import { computed, num, str, list, round } from "./core";

describe("unit conversion", () => {
  it("converts metric and imperial lengths", () => {
    expect(convert(1, "km", "m", length)).toBeCloseTo(1000, 6);
    expect(convert(1, "mi", "km", length)).toBeCloseTo(1.609344, 6);
    expect(convert(1, "KiB", "B", bytes)).toBe(1024);
  });
  it("handles offset temperature scales", () => {
    expect(convertTemperature(0, "c", "f")).toBeCloseTo(32, 6);
    expect(convertTemperature(100, "c", "f")).toBeCloseTo(212, 6);
    expect(convertTemperature(273.15, "k", "c")).toBeCloseTo(0, 6);
  });
  it("rejects unknown units", () => {
    expect(() => convert(1, "parsec", "m", length)).toThrow(/Unsupported unit/u);
  });
});

describe("finance", () => {
  it("computes compound growth and contributions", () => {
    expect(compound(1000, 0, 10)).toBeCloseTo(1000, 6);
    expect(compound(1000, 100, 1, 1)).toBeCloseTo(2000, 6);
    expect(sip(100, 0, 10)).toBe(12000);
  });
  it("produces an amortization schedule that reaches zero", () => {
    const rows = amortization(1000, 12, 1);
    expect(rows).toHaveLength(12);
    expect(rows[11].balance).toBeCloseTo(0, 2);
  });
  it("computes CAGR", () => {
    expect(cagr(1000, 4000, 2)).toBeCloseTo(100, 6);
  });
});

describe("number words and bases", () => {
  it("writes numbers and amounts in words", () => {
    expect(numberToWords(0)).toBe("zero");
    expect(numberToWords(21)).toBe("twenty-one");
    expect(numberToWords(1234)).toContain("one thousand");
    expect(amountInWords(1.5, "USD")).toContain("one USD and fifty cents");
  });
  it("round-trips Roman numerals and bases", () => {
    expect(toRoman(2026)).toBe("MMXXVI");
    expect(fromRoman("MMXXVI")).toBe(2026);
    expect(toBase(255, 16)).toBe("FF");
    expect(fromBase("FF", 16)).toBe(255);
  });
});

describe("dates", () => {
  it("computes ISO week and duration", () => {
    expect(isoWeek(new Date("2026-12-03T12:00:00Z")).week).toBe(49);
    expect(parseDuration("1h 30m")).toBe(5_400_000);
    expect(parseDuration("01:30:00")).toBe(5_400_000);
  });
  it("counts working days without holidays", () => {
    expect(workingDays(new Date("2026-12-07T00:00:00Z"), new Date("2026-12-11T00:00:00Z"))).toBe(5);
  });
  it("formats relative time", () => {
    const now = new Date("2026-12-03T00:00:00Z");
    expect(relativeTime(new Date(now.getTime() - 3 * 86400000), now)).toBe("3 days ago");
  });
});

describe("QR payloads and check digits", () => {
  it("computes check digits", () => {
    expect(ean13CheckDigit("400638133393")).toBe("1");
    expect(upcACheckDigit("03600029145")).toBe("2");
  });
  it("encodes Wi-Fi and vCard payloads", () => {
    expect(wifiPayload("Guest", "pass", "WPA")).toContain("WIFI:T:WPA;S:Guest;P:pass");
    expect(vcardPayload({ name: "Ada Lovelace", email: "ada@example.com" })).toContain("FN:Ada Lovelace");
  });
});

describe("social text", () => {
  it("transforms and splits text", () => {
    expect(fancy("abc", "bold")).not.toBe("abc");
    expect(fancy("abc", "upsideDown")).not.toBe("abc");
    expect(toHashtag("hello world")).toBe("#helloWorld");
    expect(hashtags("#one #two #one")).toEqual(["#one", "#two"]);
    expect(splitThread("one two three four", 14, false)).toHaveLength(2);
  });
});

describe("option helpers and cancellation", () => {
  it("reads options with defaults", () => {
    expect(num({ value: 5 }, "value", 1)).toBe(5);
    expect(num(undefined, "value", 7)).toBe(7);
    expect(str({ name: "Ada" }, "name")).toBe("Ada");
    expect(list({ items: "a, b" }, "items")).toEqual(["a", "b"]);
    expect(round(1.23456, 2)).toBe(1.23);
  });
  it("honours cancellation in computed tools", async () => {
    const impl = computed(() => ({ result: 1 }));
    const controller = new AbortController();
    controller.abort();
    await expect(impl({ options: {} }, { signal: controller.signal })).rejects.toThrow(/cancel/u);
  });
  it("returns JSON and text for a pure calculation", async () => {
    const impl = computed(() => ({ result: 42 }));
    const result = await impl({ options: {} }, { signal: new AbortController().signal });
    expect(result.json).toEqual({ result: 42 });
    expect(result.text).toContain("Result: 42");
  });
});
