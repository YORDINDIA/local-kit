import { describe, expect, it } from "vitest";
import { DICTIONARIES, SUPPORTED_LOCALES } from "./i18n";

// Surface sources, read as text, so the test can list every literal key a surface passes to t().
const surfaceSources = import.meta.glob(["../features/**/*.surface.tsx", "../features/**/helpers/surfaces.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(",");
const englishKeys = Object.keys(DICTIONARIES.en).sort();

describe("locale dictionaries", () => {
  it("every locale has the same keys as English", () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(Object.keys(DICTIONARIES[locale]).sort(), locale).toEqual(englishKeys);
    }
  });

  it("no translation is empty", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
        expect(value.trim(), locale + " " + key).not.toBe("");
      }
    }
  });

  it("placeholders match English in every locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
        expect(placeholders(value), locale + " " + key).toBe(placeholders(DICTIONARIES.en[key]));
      }
    }
  });
});

describe("surface keys", () => {
  const used = new Set<string>();
  for (const source of Object.values(surfaceSources)) {
    for (const match of source.matchAll(/\bt\(\s*"([^"]+)"/g)) used.add(match[1]);
  }

  it("finds the surface keys", () => {
    expect(used.size).toBeGreaterThan(100);
  });

  for (const locale of SUPPORTED_LOCALES) {
    it("every surface key resolves in " + locale, () => {
      const missing = [...used].filter((key) => !(key in DICTIONARIES[locale]));
      expect(missing).toEqual([]);
    });
  }
});
