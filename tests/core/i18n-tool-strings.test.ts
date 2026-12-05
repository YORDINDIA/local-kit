import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { DICTIONARIES, SUPPORTED_LOCALES, t } from "../../src/core/i18n";

// English text for each key added when tool strings moved into the i18n layer.
const NEW_KEYS: Array<[string, string]> = [
  ["tool.totp.base32Empty", "Enter a Base32 secret."],
  ["tool.totp.base32Invalid", "Invalid Base32 character: {char}"],
  ["tool.totp.uriInvalid", "Enter a valid otpauth:// URI."],
  ["tool.totp.uriProtocol", "The URI must start with otpauth://"],
  ["tool.totp.typeUnsupported", "Unsupported OTP type: {type}"],
  ["tool.totp.noSecret", "The otpauth URI has no secret."],
  ["tool.totp.noWebCrypto", "WebCrypto is unavailable in this context."],
  ["tool.exif.dropImage", "Drop an image to inspect."],
  ["tool.exif.field", "Field"],
  ["tool.exif.value", "Value"],
  ["tool.exif.noFields", "No EXIF found"],
  ["tool.exif.noneField", "none"],
  ["tool.exif.removed", "Metadata removed. Method: {method}."],
  ["tool.exif.containerRewritten", "The container was rewritten; pixels were not re-encoded."],
  ["tool.exif.reencoded", "This format was re-encoded to remove metadata, which can change pixel values."],
  ["tool.exif.location", "This image contains location fields. Use EXIF Remover before sharing."],
  ["tool.random.noRandom", "Secure randomness is unavailable in this context."],
  ["tool.random.noCharset", "Choose at least one character set."],
  ["tool.random.strengthWeak", "Weak"],
  ["tool.random.strengthFair", "Fair"],
  ["tool.random.strengthStrong", "Strong"],
  ["tool.random.strengthVeryStrong", "Very strong"],
  ["tool.rename.chooseFiles", "Choose files to rename."],
  ["tool.pdfEncrypt.labelPassword", "password"],
  ["tool.pdfEncrypt.labelNewPassword", "new password"],
  ["tool.pdfEncrypt.labelOwnerPassword", "owner password"],
  ["tool.pdfEncrypt.enterLabel", "Enter a {label}."],
  ["tool.pdfEncrypt.tooLong", "The {label} is longer than {max} bytes. Use a shorter one."],
  ["tool.pdfEncrypt.wrongCurrent", "The current password is wrong. No file was produced."],
  ["tool.pdfEncrypt.needsCurrent", "This PDF has an open password. Enter it in Current password."],
  ["tool.pdfEncrypt.restrictNotice", "Restrictions use AES-256. Anyone can open the file without a password. Most readers enforce the restrictions, but a determined user can bypass them. The owner password is needed to change them later."],
  ["tool.pdfEncrypt.protectNotice", "The PDF is encrypted with AES-256. Anyone who opens it needs the password. If the password is lost, the file cannot be recovered."],
  ["tool.pdfEncrypt.changeNotice", "The password is replaced with AES-256. The old password no longer opens the file."],
  ["tool.zip.studioLabel", "ZIP archive studio"],
  ["tool.zip.chooseArchiveAria", "Choose archive or files"],
  ["tool.zip.archiveLabel", "Archive"],
  ["tool.zip.modeAria", "ZIP mode"],
  ["tool.zip.tabCreate", "Create"],
  ["tool.zip.tabBrowse", "Browse"],
  ["tool.zip.tabExtract", "Extract"],
  ["tool.zip.createZip", "Create ZIP"],
  ["tool.zip.browseArchive", "Browse archive"],
  ["tool.zip.extractCount", "Extract ({count})"],
  ["tool.zip.extractAll", "Extract all"],
  ["tool.zip.addFiles", "Add files"],
  ["tool.zip.chooseZip", "Choose .zip"],
  ["tool.zip.addFolder", "Add folder"],
  ["tool.zip.selectedOne", "1 file selected ({size})"],
  ["tool.zip.selectedMany", "{count} files selected ({size})"],
  ["tool.zip.dropCreate", "Drop files or folders to zip"],
  ["tool.zip.dropExtract", "Drop a .zip archive"],
  ["tool.zip.localNote", "All compression and extraction runs locally in memory."],
  ["tool.zip.moreFiles", "+{count} more files"],
  ["tool.zip.nameLabel", "Archive name"],
  ["tool.zip.compressionLabel", "Compression"],
  ["tool.zip.store", "Store (0)"],
  ["tool.zip.fast", "Fast (1)"],
  ["tool.zip.balanced", "Balanced (6)"],
  ["tool.zip.smallest", "Smallest (9)"],
  ["tool.zip.processing", "{percent}% processing archive"],
  ["tool.zip.entries", "{count} entries"],
  ["tool.zip.archiveError", "Archive error"],
  ["tool.zip.copyList", "Copy list"],
  ["tool.zip.downloadListing", "Download listing (.txt)"],
  ["tool.zip.colPick", "Pick"],
  ["tool.zip.colEntry", "Entry"],
  ["tool.zip.colSize", "Size"],
  ["tool.zip.selectAria", "Select {name}"],
  ["tool.zip.unopenable", "This archive could not be opened."],
  ["tool.zip.fileBadge", "FILE"],
  ["tool.zip.zipBadge", "ZIP"],
  ["tool.zip.readyTitle", "Ready for archives"],
  ["tool.zip.readyBody", "Choose Create, Browse, or Extract, drop files or a .zip, and click {action}."],
  ["tool.totp.secretRequired", "Enter a Base32 secret or an otpauth:// URI."],
  ["tool.pdfUnlock.unknownMode", "Unknown PDF protection mode."],
  ["tool.pdfUnlock.passwordRequired", "This PDF requires a password. Browser-side password removal is not available."],
  ["tool.pdfUnlock.rebuiltNotice", "The output is rebuilt from rendered pages so restrictions and encryption are gone. Selectable text, links and form fields are not preserved."],
  ["tool.random.generatedNotice", "Values are generated with crypto.getRandomValues and rejection sampling. Nothing is stored or uploaded."],
  ["tool.qr.dropScanImage", "Drop a QR code screenshot or photo"],
  ["tool.qr.scanNow", "Scan QR"],
  ["tool.qr.scanCamera", "Scan with camera"],
  ["tool.qr.payload", "QR payload"],
  ["tool.qr.waitingScan", "Waiting to scan"],
  ["tool.qr.copyPayload", "Copy payload"],
  ["tool.qr.scannableVector", "Scannable vector"],
  ["tool.qr.enterContent", "Enter content"],
];

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("tool string keys", () => {
  it("defines every new key in all eight locales", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key] of NEW_KEYS) {
        const value = DICTIONARIES[locale][key];
        expect(typeof value, locale + " " + key).toBe("string");
        expect(value.trim().length, locale + " " + key).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the English text for every new key", () => {
    for (const [key, english] of NEW_KEYS) {
      expect(DICTIONARIES.en[key], key).toBe(english);
    }
  });

  it("uses the same placeholders in every locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, english] of NEW_KEYS) {
        expect(placeholders(DICTIONARIES[locale][key]), locale + " " + key).toBe(placeholders(english));
      }
    }
  });

  it("renders English output through t() with variables", () => {
    expect(t("tool.exif.removed", "en", { method: "JPEG segments" })).toBe("Metadata removed. Method: JPEG segments.");
    expect(t("tool.zip.extractCount", "en", { count: 2 })).toBe("Extract (2)");
    expect(t("tool.totp.base32Invalid", "en", { char: "!" })).toBe("Invalid Base32 character: !");
  });
});

// Every key in NEW_KEYS must appear as a quoted string in src/, outside src/core/i18n.ts.
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx|js|jsx|mjs)$/u.test(entry.name) ? [full] : [];
  });
}

describe("tool string keys are used in source", () => {
  it("references every new key outside src/core/i18n.ts", () => {
    const srcRoot = join(process.cwd(), "src");
    const i18nFile = join(srcRoot, "core", "i18n.ts");
    const corpus = sourceFiles(srcRoot)
      .filter((file) => file !== i18nFile)
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    const unreferenced = NEW_KEYS.map(([key]) => key).filter((key) =>
      !corpus.includes(`"${key}"`) && !corpus.includes(`'${key}'`) && !corpus.includes(`\`${key}\``),
    );
    expect(unreferenced).toEqual([]);
  });
});
