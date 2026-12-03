import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, hotp, otpauthUri, parseOtpauth, totp } from "./totp";

const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // "12345678901234567890"

describe("Base32", () => {
  it("round-trips bytes", () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255]);
    expect(base32Decode(base32Encode(bytes))).toEqual(bytes);
  });

  it("rejects invalid characters", () => {
    expect(() => base32Decode("ABC$")).toThrow(/Invalid Base32/);
  });
});

describe("RFC 6238 TOTP vectors", () => {
  it("matches the SHA-1 reference codes", async () => {
    expect(await totp(RFC_SECRET, { digits: 8, at: 59_000 })).toBe("94287082");
    expect(await totp(RFC_SECRET, { digits: 8, at: 1_111_111_105_000 })).toBe("07081804");
    expect(await totp(RFC_SECRET, { digits: 8, at: 1_111_111_111_000 })).toBe("14050471");
  });

  it("matches RFC 4226 HOTP counters", async () => {
    expect(await hotp(RFC_SECRET, 0, { digits: 6 })).toBe("755224");
    expect(await hotp(RFC_SECRET, 1, { digits: 6 })).toBe("287082");
    expect(await hotp(RFC_SECRET, 2, { digits: 6 })).toBe("359152");
  });
});

describe("otpauth URIs", () => {
  it("parses and rebuilds a TOTP URI", () => {
    const uri = "otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&algorithm=SHA1&digits=6&period=30";
    const parsed = parseOtpauth(uri);
    expect(parsed.type).toBe("totp");
    expect(parsed.secret).toBe("JBSWY3DPEHPK3PXP");
    expect(parsed.digits).toBe(6);
    expect(parsed.period).toBe(30);
    expect(otpauthUri(parsed)).toContain("otpauth://totp/");
  });

  it("rejects non-otpauth URIs", () => {
    expect(() => parseOtpauth("https://example.com")).toThrow(/otpauth/);
  });
});
