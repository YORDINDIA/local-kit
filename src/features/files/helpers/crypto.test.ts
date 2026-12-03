import { describe, expect, it } from "vitest";
import { decryptBytes, digest, encryptBytes, hex, packEncrypted, unpackEncrypted } from "./crypto";
import { detectSignature, extToMime, hexDump, mimeToExts } from "./inspect";

describe("WebCrypto file helpers", () => {
  it("computes known SHA-256 vectors", async () => {
    expect(await digest(new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hex(new Uint8Array([0, 15, 255]))).toBe("000fff");
  });

  it("round-trips AES-GCM encryption with a password", async () => {
    const plain = new TextEncoder().encode("secret message 🔒");
    const blob = await encryptBytes(plain, "correct horse battery staple", "note.txt", "text/plain");
    const parsed = await unpackEncrypted(blob);
    expect(parsed.name).toBe("note.txt");
    expect(parsed.salt).toHaveLength(16);
    expect(parsed.iv).toHaveLength(12);
    const result = await decryptBytes(blob, "correct horse battery staple");
    expect(await result.blob.text()).toBe("secret message 🔒");
    await expect(decryptBytes(blob, "wrong password")).rejects.toThrow(/Wrong password/);
  });

  it("rejects foreign containers", async () => {
    await expect(unpackEncrypted(new Blob(["hello"]))).rejects.toThrow(/not a Yord encrypted file/);
  });
});

describe("file signatures", () => {
  it("detects common formats by magic bytes", () => {
    expect(detectSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime).toBe("image/png");
    expect(detectSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))?.mime).toBe("application/pdf");
    expect(detectSignature(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))?.mime).toBe("application/zip");
    expect(detectSignature(new Uint8Array([0xde, 0xad, 0xbe, 0xef]))).toBeNull();
  });

  it("maps extensions and MIME types", () => {
    expect(extToMime("pdf")).toBe("application/pdf");
    expect(extToMime(".ZIP")).toBe("application/zip");
    expect(mimeToExts("application/pdf")).toContain("pdf");
  });

  it("formats hex dumps with offsets and ASCII", () => {
    const dump = hexDump(new Uint8Array([65, 66, 67, 0, 255]), 0, 16);
    expect(dump).toContain("00000000");
    expect(dump).toContain("41 42 43 00 ff");
    expect(dump).toContain("|ABC..|");
  });
});

void packEncrypted;
