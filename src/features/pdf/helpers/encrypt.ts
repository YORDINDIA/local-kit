// PDF encryption for Protect, Change Password and Restrict.
// Library: @cantoo/pdf-lib 2.11.1 (MIT). Cipher: AES-256 (ISO 32000-2).
// No WebAssembly. Needs crypto.getRandomValues, which every modern browser has.
//
// Option keys read from the tool options (the registry declares them):
//   currentPassword   open password of the input. Empty when the input has none.
//   password          protect: open password. change-password: new open password.
//   ownerPassword     protect: optional, defaults to password. restrict: required.
//   allowPrinting     boolean. Default: true for protect and change-password, false for restrict.
//   allowCopying      boolean. Same defaults as allowPrinting.
//   allowEditing      boolean. Same defaults as allowPrinting. Covers editing, annotating, forms, assembly.

import { PDFDocument } from "@cantoo/pdf-lib";
import { PdfInvalidError, PdfProtectedError, boolOpt, looksLikePdf, stringOpt } from "./pdf";

export type PdfEncryptMode = "protect" | "change-password" | "restrict";

export interface PdfEncryptResult {
  bytes: Uint8Array;
  metadata: Record<string, string | number | boolean>;
  notice: string;
}

type Options = Record<string, unknown>;

/** AES-256 (revision 6) limits each password to 127 UTF-8 bytes. */
const MAX_PASSWORD_BYTES = 127;

function checkPassword(value: string, label: string): string {
  if (value.length === 0) throw new Error(`Enter a ${label}.`);
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    throw new Error(`The ${label} is longer than ${MAX_PASSWORD_BYTES} bytes. Use a shorter one.`);
  }
  return value;
}

function permissionsFrom(o: Options, allowedByDefault: boolean) {
  const printing = boolOpt(o, "allowPrinting", allowedByDefault);
  const copying = boolOpt(o, "allowCopying", allowedByDefault);
  const editing = boolOpt(o, "allowEditing", allowedByDefault);
  return {
    printing: printing ? ("highResolution" as const) : false,
    copying,
    modifying: editing,
    annotating: editing,
    fillingForms: editing,
    documentAssembly: editing,
    contentAccessibility: true,
  };
}

/** Load the input. An empty password opens files that have no open password. */
async function loadInput(bytes: Uint8Array, currentPassword: string): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes, { password: currentPassword, updateMetadata: false, capNumbers: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/Password incorrect/i.test(message)) {
      throw new PdfProtectedError("The current password is wrong. No file was produced.");
    }
    if (/NEEDS PASSWORD|is encrypted/i.test(message)) {
      throw new PdfProtectedError("This PDF has an open password. Enter it in Current password.");
    }
    throw new PdfInvalidError();
  }
}

/**
 * Encrypt a PDF. Throws a specific error for a bad password, a non-PDF input,
 * or a missing password. Never returns unencrypted bytes for these modes.
 */
export async function encryptPdf(mode: PdfEncryptMode, bytes: Uint8Array, o: Options): Promise<PdfEncryptResult> {
  if (!looksLikePdf(bytes)) throw new PdfInvalidError();
  const currentPassword = stringOpt(o, "currentPassword", "");

  if (mode === "restrict") {
    const ownerPassword = checkPassword(stringOpt(o, "ownerPassword", ""), "owner password");
    const doc = await loadInput(bytes, currentPassword);
    // Empty user password: anyone opens the file. The permissions still apply.
    doc.encrypt({ userPassword: "", ownerPassword, permissions: permissionsFrom(o, false), algorithm: "AES-256" });
    const out = await doc.save({ useObjectStreams: true, addDefaultPage: false });
    return {
      bytes: out,
      metadata: { encrypted: true, algorithm: "AES-256", openPassword: false, printing: boolOpt(o, "allowPrinting", false), copying: boolOpt(o, "allowCopying", false), editing: boolOpt(o, "allowEditing", false) },
      notice: "Restrictions use AES-256. Anyone can open the file without a password. Most readers enforce the restrictions, but a determined user can bypass them. The owner password is needed to change them later.",
    };
  }

  const userPassword = checkPassword(stringOpt(o, "password", ""), mode === "protect" ? "password" : "new password");
  const ownerRaw = stringOpt(o, "ownerPassword", "");
  const ownerPassword = ownerRaw === "" ? userPassword : checkPassword(ownerRaw, "owner password");
  const doc = await loadInput(bytes, currentPassword);
  doc.encrypt({ userPassword, ownerPassword, permissions: permissionsFrom(o, true), algorithm: "AES-256" });
  const out = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return {
    bytes: out,
    metadata: { encrypted: true, algorithm: "AES-256", openPassword: true, printing: boolOpt(o, "allowPrinting", true), copying: boolOpt(o, "allowCopying", true), editing: boolOpt(o, "allowEditing", true) },
    notice: mode === "protect"
      ? "The PDF is encrypted with AES-256. Anyone who opens it needs the password. If the password is lost, the file cannot be recovered."
      : "The password is replaced with AES-256. The old password no longer opens the file.",
  };
}
