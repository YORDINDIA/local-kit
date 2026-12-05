import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
// pdf.js legacy build runs in node without a worker. Used only as the independent reader.
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { encryptPdf } from "./encrypt";

const PAGE_TEXT = ["PAGE-ONE-SECRET", "PAGE-TWO-SECRET"];

/** pdf.js permission flags (PDF 32000-1 table 22). */
const PERM = {
  print: 0x004,
  modify: 0x008,
  copy: 0x010,
  annotate: 0x020,
  fillForms: 0x100,
  accessibility: 0x200,
  assemble: 0x400,
  printHigh: 0x800,
} as const;

async function sample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const line of PAGE_TEXT) doc.addPage([300, 200]).drawText(line);
  return doc.save();
}

const latin1 = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

/** Opens with pdf.js. Resolves with the page count, rejects when the password is refused. */
async function openWith(bytes: Uint8Array, password: string): Promise<number> {
  const task = pdfjs.getDocument({ data: bytes.slice(), password, disableFontFace: true, useSystemFonts: false });
  try {
    const doc = await task.promise;
    return doc.numPages;
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

/** Reads the enabled permission flags from pdf.js. Empty when the file has no restrictions. */
async function permissionsWith(bytes: Uint8Array, password: string): Promise<number[]> {
  const task = pdfjs.getDocument({ data: bytes.slice(), password, disableFontFace: true, useSystemFonts: false });
  try {
    const doc = await task.promise;
    return Array.from((await doc.getPermissions()) ?? []);
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

/** Raw /P value of the encryption dictionary. */
function rawPermissionBits(bytes: Uint8Array): number {
  const match = /\/P\s*(-?\d+)/.exec(latin1(bytes));
  if (!match) throw new Error("No /P entry in the encryption dictionary.");
  return Number(match[1]);
}

describe("AES-256 encryption structure", () => {
  it("protect writes V 5, R 6 and AESV3 in the encryption dictionary", async () => {
    const out = await encryptPdf("protect", await sample(), { password: "user-pw", ownerPassword: "owner-pw" });
    const text = latin1(out.bytes);
    expect(text).toMatch(/\/Filter\s*\/Standard/);
    expect(text).toMatch(/\/V\s+5\b/);
    expect(text).toMatch(/\/R\s+6\b/);
    expect(text).toMatch(/\/AESV3\b/);
    for (const line of PAGE_TEXT) expect(text).not.toContain(line);
  });

  it("does not return the password in metadata or notice", async () => {
    const out = await encryptPdf("protect", await sample(), { password: "user-pw-XYZ", ownerPassword: "owner-pw-XYZ" });
    const serialised = JSON.stringify({ metadata: out.metadata, notice: out.notice });
    expect(serialised).not.toContain("user-pw-XYZ");
    expect(serialised).not.toContain("owner-pw-XYZ");
  });
});

describe("protect: independent reader (pdf.js)", () => {
  it("opens with the password and reports both pages", async () => {
    const out = await encryptPdf("protect", await sample(), { password: "user-pw" });
    expect(await openWith(out.bytes, "user-pw")).toBe(2);
  });

  it("refuses to open without a password and with a wrong password", async () => {
    const out = await encryptPdf("protect", await sample(), { password: "user-pw" });
    await expect(openWith(out.bytes, "")).rejects.toThrow();
    await expect(openWith(out.bytes, "wrong-pw")).rejects.toThrow();
  });
});

describe("change-password: independent reader (pdf.js)", () => {
  it("requires the current password and writes a file that opens only with the new one", async () => {
    const original = await encryptPdf("protect", await sample(), { password: "old-pw" });
    const changed = await encryptPdf("change-password", original.bytes, { currentPassword: "old-pw", password: "new-pw" });
    expect(await openWith(changed.bytes, "new-pw")).toBe(2);
    await expect(openWith(changed.bytes, "old-pw")).rejects.toThrow();
    await expect(openWith(changed.bytes, "")).rejects.toThrow();
  });

  it("asks for the current password when the input is encrypted, and produces no output", async () => {
    const original = await encryptPdf("protect", await sample(), { password: "old-pw" });
    await expect(encryptPdf("change-password", original.bytes, { password: "new-pw" })).rejects.toThrow(/Current password/);
    await expect(encryptPdf("change-password", original.bytes, { currentPassword: "nope", password: "new-pw" })).rejects.toThrow(/current password is wrong/);
  });

  it("sets a password on an unencrypted input when the current password is empty", async () => {
    const changed = await encryptPdf("change-password", await sample(), { currentPassword: "", password: "fresh-pw" });
    expect(await openWith(changed.bytes, "fresh-pw")).toBe(2);
    await expect(openWith(changed.bytes, "")).rejects.toThrow();
  });
});

describe("restrict: permissions (pdf.js and raw /P)", () => {
  it("defaults block printing, copying and editing, and open with an empty password", async () => {
    const out = await encryptPdf("restrict", await sample(), { ownerPassword: "owner-only" });
    expect(await openWith(out.bytes, "")).toBe(2);
    const flags = await permissionsWith(out.bytes, "");
    expect(flags).not.toContain(PERM.print);
    expect(flags).not.toContain(PERM.copy);
    expect(flags).not.toContain(PERM.modify);
    const p = rawPermissionBits(out.bytes);
    expect(p & PERM.print).toBe(0);
    expect(p & PERM.copy).toBe(0);
    expect(p & PERM.modify).toBe(0);
  });

  it("sets printing only when allowPrinting is true", async () => {
    const out = await encryptPdf("restrict", await sample(), { ownerPassword: "owner-only", allowPrinting: true });
    const flags = await permissionsWith(out.bytes, "");
    expect(flags).toContain(PERM.print);
    expect(flags).toContain(PERM.printHigh);
    expect(flags).not.toContain(PERM.copy);
    expect(flags).not.toContain(PERM.modify);
    expect(rawPermissionBits(out.bytes) & PERM.print).not.toBe(0);
  });

  it("sets copying and editing flags together when allowed", async () => {
    const out = await encryptPdf("restrict", await sample(), { ownerPassword: "owner-only", allowCopying: true, allowEditing: true });
    const flags = await permissionsWith(out.bytes, "");
    expect(flags).toContain(PERM.copy);
    expect(flags).toContain(PERM.modify);
    expect(flags).toContain(PERM.annotate);
    expect(flags).toContain(PERM.fillForms);
    expect(flags).toContain(PERM.assemble);
    expect(flags).not.toContain(PERM.print);
  });

  it("applies restrictions to an input that has an open password", async () => {
    const original = await encryptPdf("protect", await sample(), { password: "in-pw" });
    const out = await encryptPdf("restrict", original.bytes, { currentPassword: "in-pw", ownerPassword: "owner-only", allowPrinting: true });
    expect(await openWith(out.bytes, "")).toBe(2);
    expect(await permissionsWith(out.bytes, "")).toContain(PERM.print);
  });
});
// @input-end
