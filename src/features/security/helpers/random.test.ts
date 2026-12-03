import { describe, expect, it } from "vitest";
import { CHARSETS, base64url, entropyBits, generatePassword, pickChars, strengthLabel } from "./random";
import { fromBase64Url, hashBytes, hmacBytes, toBase64Url, utf8 } from "./crypto";

describe("secure generators", () => {
  it("respects the requested character set", () => {
    const pin = pickChars(64, CHARSETS.digits);
    expect(pin).toMatch(/^\d{64}$/);
    expect(pickChars(32, CHARSETS.hex)).toMatch(/^[0-9a-f]{32}$/);
  });

  it("includes each selected character class when length allows", () => {
    const value = generatePassword({ length: 16, lower: true, upper: true, digits: true, symbols: true });
    expect(value).toHaveLength(16);
    expect(value).toMatch(/[a-z]/);
    expect(value).toMatch(/[A-Z]/);
    expect(value).toMatch(/\d/);
    expect(value).toMatch(/[^A-Za-z0-9]/);
  });

  it("estimates entropy and labels strength", () => {
    expect(entropyBits(8, 16)).toBe(32);
    expect(strengthLabel(32)).toBe("Weak");
    expect(strengthLabel(100)).toBe("Very strong");
  });

  it("round-trips base64url", () => {
    const bytes = new Uint8Array([0, 251, 255, 128]);
    expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
    expect(base64url(bytes)).toBe(toBase64Url(bytes));
  });
});

describe("hash and HMAC", () => {
  it("matches known digests", async () => {
    expect(await hashBytes(utf8("abc"), "SHA-256")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(await hashBytes(utf8("abc"), "SHA-1")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
  });

  it("matches RFC 4231 HMAC-SHA256 vector", async () => {
    const key = new Uint8Array(20).fill(0x0b);
    expect(await hmacBytes(utf8("Hi There"), String.fromCharCode(...key), "SHA-256"))
      .toBe("b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7");
  });
});
