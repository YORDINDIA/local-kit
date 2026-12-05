import { describe, expect, it } from "vitest";
import { parsePath } from "./routes";

describe("parsePath", () => {
  it("parses home, category, tool, and page routes in every locale form", () => {
    expect(parsePath("/")).toEqual({ locale: "en", route: { kind: "home" } });
    expect(parsePath("/zh/")).toEqual({ locale: "zh", route: { kind: "home" } });
    expect(parsePath("/images/")).toEqual({ locale: "en", route: { kind: "category", id: "images" } });
    expect(parsePath("/ar/pdf/")).toEqual({ locale: "ar", route: { kind: "category", id: "pdf" } });
    expect(parsePath("/tools/word-counter/")).toEqual({ locale: "en", route: { kind: "tool", id: "word-counter" } });
    expect(parsePath("/zh/tools/word-counter/")).toEqual({ locale: "zh", route: { kind: "tool", id: "word-counter" } });
    expect(parsePath("/settings/")).toEqual({ locale: "en", route: { kind: "page", id: "settings" } });
    expect(parsePath("/de/privacy")).toEqual({ locale: "de", route: { kind: "page", id: "privacy" } });
  });

  it("returns the notfound route for unknown paths", () => {
    expect(parsePath("/this-route-does-not-exist/")).toEqual({ locale: "en", route: { kind: "notfound" } });
    expect(parsePath("/zh/this-route-does-not-exist/")).toEqual({ locale: "zh", route: { kind: "notfound" } });
    expect(parsePath("/tools/")).toEqual({ locale: "en", route: { kind: "notfound" } });
    expect(parsePath("/xx/images/")).toEqual({ locale: "en", route: { kind: "notfound" } });
  });
});
