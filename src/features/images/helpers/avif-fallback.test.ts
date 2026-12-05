import { describe, expect, it } from "vitest";
import { resolveAvifFormat } from "./avif-fallback";

describe("resolveAvifFormat", () => {
  it("moves AVIF to JPEG and flags the notice when this browser cannot encode AVIF", () => {
    expect(resolveAvifFormat("avif", false)).toEqual({ format: "jpeg", fellBack: true });
  });

  it("keeps AVIF when this browser can encode it", () => {
    expect(resolveAvifFormat("avif", true)).toEqual({ format: "avif", fellBack: false });
  });

  it("waits while the encode probe is still running", () => {
    expect(resolveAvifFormat("avif", null)).toEqual({ format: "avif", fellBack: false });
  });

  it("leaves other formats alone when AVIF is unavailable", () => {
    expect(resolveAvifFormat("webp", false)).toEqual({ format: "webp", fellBack: false });
    expect(resolveAvifFormat("jpeg", false)).toEqual({ format: "jpeg", fellBack: false });
  });
});
