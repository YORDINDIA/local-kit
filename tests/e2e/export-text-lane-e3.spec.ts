import { expect, test, type Page } from "@playwright/test";
import { downloadFormat, runTool, TEXT_SAMPLE, type Sample, type ToolInput } from "./export-helpers";

// Byte checks for the 12 text rows added to the export matrix.
// Each test sets the real controls, runs the tool, downloads the export, and checks the file.
// Pass rule: the file is not empty, is valid UTF-8 with no NUL byte, and parses as JSON where the row is json.
// Passwords are test values only, set through the password option type. They are never stored.

const TEST_PASSWORD = "lane-e3-test-pw";

function fileProblem(format: "txt" | "json", bytes: Buffer): string | null {
  if (bytes.length === 0) return "file is empty";
  if (bytes.includes(0)) return "file contains a NUL byte";
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "file is not valid UTF-8";
  }
  if (format === "txt" && text.trim() === "") return "txt file has no text";
  if (format === "json") {
    try {
      JSON.parse(text);
    } catch (error) {
      return `JSON.parse failed: ${(error as Error).message}`;
    }
  }
  return null;
}

async function runAndCheck(page: Page, tool: ToolInput, sample: Sample, format: "txt" | "json"): Promise<void> {
  await runTool(page, tool, sample);
  const { bytes, filename } = await downloadFormat(page, format);
  expect(filename.endsWith(`.${format}`), `file extension (got ${filename})`).toBe(true);
  expect(fileProblem(format, bytes)).toBeNull();
}

// entry: encrypt-text/txt (text)
test("encrypt-text -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "encrypt-text", input: "text", accepts: null }, { text: TEXT_SAMPLE, options: { password: TEST_PASSWORD } }, "txt");
});

// entry: decrypt-text/txt (text). Input is the Base64 ciphertext from encrypt-text with the same test password.
test("decrypt-text -> txt", async ({ page }) => {
  const encrypt: ToolInput = { id: "encrypt-text", input: "text", accepts: null };
  await runTool(page, encrypt, { text: TEXT_SAMPLE, options: { password: TEST_PASSWORD } });
  const { bytes: cipherBytes } = await downloadFormat(page, "txt");
  const cipher = cipherBytes.toString("utf8").trim();
  expect(cipher.length, "encrypt-text produced ciphertext").toBeGreaterThan(0);
  await runAndCheck(page, { id: "decrypt-text", input: "text", accepts: null }, { text: cipher, options: { password: TEST_PASSWORD } }, "txt");
});

// entry: jwt-generator/txt (developer). The secret uses the password option type.
test("jwt-generator -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "jwt-generator", input: "text", accepts: null }, { text: '{"sub":"local.kit","iat":1700000000}', options: { secret: TEST_PASSWORD } }, "txt");
});

// entry: query-string-builder/txt (developer)
test("query-string-builder -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "query-string-builder", input: "text", accepts: null }, { text: "name=Local Kit\nlang=en" }, "txt");
});

// entry: utm-builder/txt (developer)
test("utm-builder -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "utm-builder", input: "text", accepts: null }, { text: "url=https://example.com/offer\nsource=newsletter\nmedium=email\ncampaign=spring-sale" }, "txt");
});

// entry: conventional-commit/txt (developer)
test("conventional-commit -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "conventional-commit", input: "text", accepts: null }, { text: "add login page" }, "txt");
});

// entry: hex-viewer/txt (developer). Takes one file.
test("hex-viewer -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "hex-viewer", input: "file", accepts: ["*/*"] }, { files: ["sample.png"] }, "txt");
});

// entry: hex-viewer/json (developer). Takes one file.
test("hex-viewer -> json", async ({ page }) => {
  await runAndCheck(page, { id: "hex-viewer", input: "file", accepts: ["*/*"] }, { files: ["sample.png"] }, "json");
});

// entry: pdf-compare/txt (pdf). Takes two PDFs.
test("pdf-compare -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "pdf-compare", input: "files", accepts: ["application/pdf"], multiple: true }, { files: ["sample.pdf", "template-three-page.pdf"] }, "txt");
});

// entry: pdf-compare/json (pdf). Takes two PDFs.
test("pdf-compare -> json", async ({ page }) => {
  await runAndCheck(page, { id: "pdf-compare", input: "files", accepts: ["application/pdf"], multiple: true }, { files: ["sample.pdf", "template-three-page.pdf"] }, "json");
});

// entry: color-blindness-simulator/txt (images)
test("color-blindness-simulator -> txt", async ({ page }) => {
  await runAndCheck(page, { id: "color-blindness-simulator", input: "text", accepts: null }, { text: "#ff5a1f\n#2e8f96\n#23885a\n#1d1c1a" }, "txt");
});

// entry: color-blindness-simulator/json (images)
test("color-blindness-simulator -> json", async ({ page }) => {
  await runAndCheck(page, { id: "color-blindness-simulator", input: "text", accepts: null }, { text: "#ff5a1f\n#2e8f96\n#23885a\n#1d1c1a" }, "json");
});
