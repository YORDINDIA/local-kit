import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
// pdf.js legacy build runs in node without a worker. Used only as an independent reader.
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { encryptPdf } from "./encrypt";

const SECRET = "SECRET-TEXT-42";

async function sample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([300, 200]).drawText(SECRET);
  return doc.save();
}

const latin1 = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

/** Resolves with the page count, or rejects when pdf.js refuses the password. */
async function openWith(bytes: Uint8Array, password: string): Promise<number> {
  const task = pdfjs.getDocument({ data: bytes.slice(), password, disableFontFace: true, useSystemFonts: false });
  try {
    const doc = await task.promise;
    return doc.numPages;
  } finally {
    await task.destroy();
  }
}

describe("protect", () => {
  it("writes an AES-256 encrypted PDF that opens only with the password", async () => {
    const result = await encryptPdf("protect", await sample(), { password: "user-pw", ownerPassword: "owner-pw" });
    const text = latin1(result.bytes);
    expect(latin1(result.bytes.subarray(0, 5))).toBe("%PDF-");
    expect(text).toMatch(/\/Encrypt\b/);
    expect(text).toMatch(/\/AESV3/);
    expect(text).not.toContain(SECRET);

    await expect(PDFDocument.load(result.bytes)).rejects.toThrow();
    const withPassword = await PDFDocument.load(result.bytes, { password: "user-pw" });
    expect(withPassword.getPageCount()).toBe(1);

    expect(await openWith(result.bytes, "user-pw")).toBe(1);
    await expect(openWith(result.bytes, "")).rejects.toThrow();
    await expect(openWith(result.bytes, "wrong")).rejects.toThrow();
  });

  it("uses the open password as owner password when none is given", async () => {
    const result = await encryptPdf("protect", await sample(), { password: "only-pw" });
    expect(await openWith(result.bytes, "only-pw")).toBe(1);
  });

  it("refuses an empty password", async () => {
    await expect(encryptPdf("protect", await sample(), { password: "" })).rejects.toThrow(/Enter a password/);
  });

  it("refuses a password longer than 127 bytes", async () => {
    await expect(encryptPdf("protect", await sample(), { password: "x".repeat(128) })).rejects.toThrow(/127 bytes/);
  });

  it("refuses a non-PDF input", async () => {
    const notPdf = new TextEncoder().encode("hello");
    await expect(encryptPdf("protect", notPdf, { password: "pw" })).rejects.toThrow();
  });
});

describe("change-password", () => {
  it("replaces the open password", async () => {
    const protectedPdf = await encryptPdf("protect", await sample(), { password: "old-pw" });
    const changed = await encryptPdf("change-password", protectedPdf.bytes, { currentPassword: "old-pw", password: "new-pw" });
    expect(latin1(changed.bytes.subarray(0, 5))).toBe("%PDF-");
    expect(await openWith(changed.bytes, "new-pw")).toBe(1);
    await expect(openWith(changed.bytes, "old-pw")).rejects.toThrow();
  });

  it("reports a wrong current password and produces no file", async () => {
    const protectedPdf = await encryptPdf("protect", await sample(), { password: "old-pw" });
    await expect(
      encryptPdf("change-password", protectedPdf.bytes, { currentPassword: "nope", password: "new-pw" }),
    ).rejects.toThrow(/current password is wrong/);
  });

  it("asks for the current password when the input has an open password", async () => {
    const protectedPdf = await encryptPdf("protect", await sample(), { password: "old-pw" });
    await expect(
      encryptPdf("change-password", protectedPdf.bytes, { password: "new-pw" }),
    ).rejects.toThrow(/Current password/);
  });
});

describe("restrict", () => {
  const permissionBits = (bytes: Uint8Array) => {
    const match = /\/P\s*(-?\d+)/.exec(latin1(bytes));
    if (!match) throw new Error("No /P entry in the encryption dictionary.");
    return Number(match[1]);
  };

  it("opens without a password and blocks printing, copying and editing by default", async () => {
    const result = await encryptPdf("restrict", await sample(), { ownerPassword: "owner-only" });
    expect(latin1(result.bytes)).toMatch(/\/Encrypt\b/);
    expect(await openWith(result.bytes, "")).toBe(1);
    const p = permissionBits(result.bytes);
    expect(p & 4).toBe(0); // print
    expect(p & 8).toBe(0); // modify
    expect(p & 16).toBe(0); // copy
  });

  it("lets the user allow printing when asked", async () => {
    const result = await encryptPdf("restrict", await sample(), { ownerPassword: "owner-only", allowPrinting: true });
    expect(permissionBits(result.bytes) & 4).not.toBe(0);
  });

  it("requires an owner password", async () => {
    await expect(encryptPdf("restrict", await sample(), {})).rejects.toThrow(/owner password/);
  });
});
