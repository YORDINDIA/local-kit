import { expect, test, type Page } from "@playwright/test";
import {
  jpegFixture, pdfFixture, pngFixture, textFixture, zipFixture,
  runToolUI, watchErrors, expectClean,
} from "./utils";

type RunResult = Awaited<ReturnType<typeof runToolUI>>;

async function expectReal(result: RunResult, slug: string) {
  expect(result.error, `${slug} runner error: ${result.error ?? ""}`).toBeUndefined();
  expect(result.output.length + result.metadata.length, `${slug} produced no output`).toBeGreaterThan(0);
  expect(result.output, `${slug} output is a placeholder`).not.toMatch(/^identity|stub|not implemented$/i);
}

/* --------------------------- text and data --------------------------- */

const TEXT_CASES: Array<[string, string, RegExp]> = [
  ["remove-duplicate-lines", "alpha\nalpha\nbeta\n", /alpha\s+beta/],
  ["uppercase", "Hello world", /HELLO WORLD/],
  ["lowercase", "Hello WORLD", /hello world/],
  ["slug-generator", "Hello Big World", /hello-big-world/],
  ["extract-urls", "See https://example.com/a and http://test.io/b now", /example\.com\/a/],
  ["extract-emails", "Mail ada@example.com or bob@test.org", /ada@example\.com/],
  ["base64", "hello", /aGVsbG8=/],
  ["base64-decode", "aGVsbG8=", /hello/],
  ["hash-generator", "abc", /ba7816bf8f01cfea/],
  ["word-counter", "one two three", /words/i],
  ["lorem-ipsum", "", /lorem|dolor/i],
  ["line-numbers", "a\nb\nc", /1\s*:?\s*a/],
  ["sort-lines", "banana\napple\ncherry", /apple/],
  ["reverse-lines", "a\nb\nc", /c\s+b\s+a/],
  ["trim-whitespace", "  a  \n  b  ", /a\s+b/],
  ["statistics-calculator", "1\n2\n3\n4\n5", /3/],
  ["text-analyzer", "The quick brown fox.", /words/i],
];

for (const [slug, text, expected] of TEXT_CASES) {
  test(`runner: ${slug} transforms text through the UI`, async ({ page }) => {
    const watch = watchErrors(page);
    const result = await runToolUI(page, slug, { text });
    await expectReal(result, slug);
    expect(`${result.output}\n${result.metadata}`, `${slug} expected ${expected}`).toMatch(expected);
    expectClean(watch, slug);
  });
}

test("runner: find-replace exposes search and replace controls and reports a real replacement", async ({ page }) => {
  await page.goto("/tools/find-replace/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  const search = page.locator("#option-search");
  const replace = page.locator("#option-replace");
  expect(await search.count(), "find-replace must expose a search option").toBe(1);
  expect(await replace.count(), "find-replace must expose a replace option").toBe(1);
  await search.fill("cat");
  await replace.fill("dog");
  await page.locator('[data-qa="tool-input"]').fill("cat cat sat");
  await page.locator('[data-qa="tool-run"]').first().click();
  await page.waitForFunction(() => {
    const pane = document.querySelector('[data-qa="tool-output"]');
    return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
  }, null, { timeout: 20000 });
  expect(await page.locator('[data-qa="tool-error"]').count()).toBe(0);
  expect(await page.locator('[data-qa="tool-output"]').innerText()).toMatch(/dog dog sat/);
});

test("runner: JSON Studio formats real JSON through its custom surface", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/json-studio/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('textarea[aria-label="JSON input"]')).toBeVisible();
  await page.locator('textarea[aria-label="JSON input"]').fill('{"b":2,"a":1}');
  await page.locator(".dsh-feature-toolbar button", { hasText: "Run" }).click();
  await expect(page.locator(".dsh-feature-text")).toBeVisible({ timeout: 15000 });
  const output = await page.locator(".dsh-feature-text").innerText();
  expect(output).toMatch(/"b"/);
  expect(output).toMatch(/"a"/);
  expectClean(watch, "json-studio");
});

test("runner: CSV to JSON converts a pasted CSV through its custom surface", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/csv-to-json/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-csv"]')).toBeVisible();
  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.setData("text/plain", "name,age\nAlice,30\nBob,25\n");
    document.body.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer }));
  });
  await page.locator(".dsh-feature-toolbar button", { hasText: "Run" }).click();
  const output = page.locator(".dsh-feature-html, .dsh-feature-text").first();
  await expect(output).toBeVisible({ timeout: 15000 });
  const text = await output.innerText();
  expect(text, `CSV output was ${text}`).toMatch(/Alice/);
  expect(text).toMatch(/30/);
  expectClean(watch, "csv-to-json");
});

/* --------------------------- images --------------------------- */

test("runner: image-convert produces a real PNG from JPEG", async ({ page }) => {
  const watch = watchErrors(page);
  const result = await runToolUI(page, "image-convert", { files: [jpegFixture()] });
  await expectReal(result, "image-convert");
  await page.locator('[data-qa="tool-export"] > button').first().click();
  const items = await page.locator('[data-qa="tool-export-item"]').allInnerTexts();
  expect(items.join(" "), `export menu: ${items.join(" | ")}`).toMatch(/\.png/);
  const image = page.locator(".preview--image img");
  if (await image.count()) {
    const size = await image.evaluate((node: HTMLImageElement) => ({ w: node.naturalWidth, h: node.naturalHeight }));
    expect(size.w, "preview image has real pixels").toBeGreaterThan(0);
  }
  expectClean(watch, "image-convert");
});

test("runner: jpg-to-png alias produces a PNG file", async ({ page }) => {
  const result = await runToolUI(page, "jpg-to-png", { files: [jpegFixture()] });
  await expectReal(result, "jpg-to-png");
  await page.locator('[data-qa="tool-export"] > button').first().click();
  expect((await page.locator('[data-qa="tool-export-item"]').allInnerTexts()).join(" ")).toMatch(/\.png/);
});

test("runner: image-resize applies width and height options", async ({ page }) => {
  const result = await runToolUI(page, "image-resize", { files: [pngFixture()], numbers: { width: 4, height: 4 } });
  await expectReal(result, "image-resize");
  expect(`${result.output}\n${result.metadata}`).toMatch(/4/);
});

test("runner: grayscale image effect produces a new image", async ({ page }) => {
  const result = await runToolUI(page, "grayscale-image", { files: [pngFixture()] });
  await expectReal(result, "grayscale-image");
  await page.locator('[data-qa="tool-export"] > button').first().click();
  expect((await page.locator('[data-qa="tool-export-item"]').allInnerTexts()).join(" ")).toMatch(/\.png/);
});

test("runner: image-metadata reports real dimensions", async ({ page }) => {
  const result = await runToolUI(page, "image-metadata", { files: [pngFixture()] });
  await expectReal(result, "image-metadata");
  expect(`${result.output}\n${result.metadata}`).toMatch(/8/);
});

test("runner: image-compress custom surface compresses a dropped PNG", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/image-compress/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".image-compress")).toBeVisible();
  await page.locator('.image-compress input[type="file"]').setInputFiles(pngFixture("surface.png"));
  await expect(page.locator(".image-compress button", { hasText: /^Compress$/ })).toBeEnabled({ timeout: 10000 });
  await page.locator(".image-compress button", { hasText: /^Compress$/ }).click();
  await expect(page.locator(".image-compress .preview--image img")).toBeVisible({ timeout: 20000 });
  const text = await page.locator(".image-compress .pane--output").innerText();
  expect(text).toMatch(/Original size[\s\S]*77 B[\s\S]*Compressed size[\s\S]*\d+\s*B/);
  expectClean(watch, "image-compress");
});

/* --------------------------- PDF --------------------------- */

test("runner: pdf-merge combines two PDFs", async ({ page }) => {
  const watch = watchErrors(page);
  const one = await pdfFixture(2, "first.pdf");
  const two = await pdfFixture(3, "second.pdf");
  const result = await runToolUI(page, "pdf-merge", { files: [one, two] });
  await expectReal(result, "pdf-merge");
  expect(`${result.output}\n${result.metadata}`).toMatch(/pages/i);
  expectClean(watch, "pdf-merge");
});

test("runner: pdf-split emits one file per page", async ({ page }) => {
  const result = await runToolUI(page, "pdf-split", { files: [await pdfFixture(3)], selects: { mode: "each" } });
  await expectReal(result, "pdf-split");
  await page.locator('[data-qa="tool-export"] > button').first().click();
  const items = await page.locator('[data-qa="tool-export-item"]').allInnerTexts();
  expect(items.length, `expected at least 3 file exports, got ${items.join(" | ")}`).toBeGreaterThanOrEqual(3);
});

test("runner: pdf-to-text extracts the embedded text layer", async ({ page }) => {
  const result = await runToolUI(page, "pdf-to-text", { files: [await pdfFixture(1)] });
  await expectReal(result, "pdf-to-text");
  expect(result.output).toMatch(/Page 1/);
});

test("runner: pdf-inspector reports page count", async ({ page }) => {
  const result = await runToolUI(page, "pdf-inspector", { files: [await pdfFixture(2)] });
  await expectReal(result, "pdf-inspector");
  expect(`${result.output}\n${result.metadata}`).toMatch(/pages/i);
});

test("runner: text-to-pdf creates a PDF file", async ({ page }) => {
  const result = await runToolUI(page, "text-to-pdf", { text: "Hello from the local PDF tool" });
  await expectReal(result, "text-to-pdf");
  await page.locator('[data-qa="tool-export"] > button').first().click();
  expect((await page.locator('[data-qa="tool-export-item"]').allInnerTexts()).join(" ")).toMatch(/\.pdf/);
});

/* --------------------------- files and security --------------------------- */

test("runner: zip-create custom surface produces a downloadable ZIP", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/zip-create/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-zip"]')).toBeVisible();
  await page.locator('[data-qa="feature-zip"] input[type="file"]').first().setInputFiles({
    name: "inside.txt", mimeType: "text/plain", buffer: Buffer.from("zip payload\n"),
  });
  await page.locator('[data-qa="feature-zip"] .pane__actions button', { hasText: /Create ZIP/ }).click();
  await expect(page.locator('[data-qa="feature-zip"] .output-actions button', { hasText: /Download/ })).toBeVisible({ timeout: 20000 });
  expect(await page.locator('[data-qa="feature-zip"] .output-actions button', { hasText: /Download/ }).innerText()).toMatch(/\.zip/);
  expectClean(watch, "zip-create");
});

test("runner: zip-tool extracts entries from a real ZIP", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/zip-tool/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-zip"]')).toBeVisible();
  await page.locator('[data-qa="feature-zip"] input[type="file"]').first().setInputFiles([
    { name: "sample.zip", mimeType: "application/zip", buffer: zipFixture().buffer },
  ]);
  await page.locator('[data-qa="feature-zip"] .pane__actions button', { hasText: /Extract/ }).click();
  await expect(page.locator('[data-qa="feature-zip"] .output-actions button', { hasText: /Download/ }).first()).toBeVisible({ timeout: 20000 });
  expectClean(watch, "zip-tool");
});

test("runner: zip-browser lists entries from a real ZIP", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/zip-browser/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-zip"]')).toBeVisible();
  await expect(page.locator('[data-qa="feature-zip"] [role="tab"][aria-selected="true"]'), "zip-browser must default to browse tab").toContainText("Browse");
  await page.locator('[data-qa="feature-zip"] input[type="file"]').first().setInputFiles([
    { name: "sample.zip", mimeType: "application/zip", buffer: zipFixture().buffer },
  ]);
  await page.locator('[data-qa="feature-zip"] .pane__actions button', { hasText: /Browse archive/ }).click();
  await expect(page.locator('[data-qa="feature-zip"] table')).toBeVisible({ timeout: 20000 });
  expect(await page.locator('[data-qa="feature-zip"] table').innerText()).toMatch(/hello\.txt/);
  expectClean(watch, "zip-browser");
});

test("runner: password-generator surface returns a real random secret", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/password-generator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-secret"]')).toBeVisible();
  await page.locator('[data-qa="feature-secret"] button', { hasText: "Generate" }).first().click();
  await expect(page.locator(".surface-result pre")).toBeVisible();
  const secret = (await page.locator(".surface-result pre").innerText()).trim();
  expect(secret.length).toBeGreaterThanOrEqual(16);
  expect(secret).toMatch(/[A-Za-z0-9]/);
  expect(await page.locator(".surface-result").innerText()).toMatch(/bits of entropy/);
  expectClean(watch, "password-generator");
});

test("runner: file-hash hashes real file bytes", async ({ page }) => {
  await page.goto("/tools/file-hash/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  expect(await page.locator('[data-qa="tool-tab-files"]').count(), "file-hash must accept a file input").toBe(1);
  const result = await runToolUI(page, "file-hash", { files: [textFixture("abc.txt", "abc")] });
  await expectReal(result, "file-hash");
  expect(`${result.output}\n${result.metadata}`).toMatch(/ba7816bf8f01cfea/);
});

test("runner: file-inspector reports file metadata", async ({ page }) => {
  const result = await runToolUI(page, "file-inspector", { files: [textFixture("sample.txt", "hello world")] });
  await expectReal(result, "file-inspector");
  expect(`${result.output}\n${result.metadata}`).toMatch(/sha|size|type/i);
});

/* --------------------------- utilities and media --------------------------- */

test("runner: QR generator produces a real SVG or PNG", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/qr-generator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-qr"]')).toBeVisible();
  await page.locator('[data-qa="feature-qr"] input[type="url"]').fill("https://example.com/qa");
  await expect(page.locator('[data-qa="feature-qr"] .feature-surface__stage svg')).toBeVisible({ timeout: 10000 });
  await page.locator('[data-qa="feature-qr"] .pane__actions button', { hasText: "Generate" }).click();
  await expect(page.locator('[data-qa="feature-qr"] .preview')).toContainText("https://example.com/qa");
  expectClean(watch, "qr-generator");
});

test("runner: tone generator produces an audio result without input", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/tone-generator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".tone-generator")).toBeVisible();
  await page.locator(".tone-generator button", { hasText: "Render WAV" }).click();
  await expect(page.locator(".tone-generator audio")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".tone-generator button", { hasText: "Download WAV" })).toBeVisible();
  expectClean(watch, "tone-generator");
});

test("runner: scientific calculator computes an expression", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/scientific-calculator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-calc"]')).toBeVisible();
  await page.locator('[data-qa="feature-calc"] button', { hasText: "Calculate" }).click();
  await expect(page.locator('[data-qa="feature-calc"] .pane--output')).toContainText(/\d/, { timeout: 10000 });
  expectClean(watch, "scientific-calculator");
});

test("runner: unit converter returns a converted number", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/unit-converter/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-unit"]')).toBeVisible();
  await page.locator('[data-qa="feature-unit"] button', { hasText: "Calculate" }).click();
  await expect(page.locator('[data-qa="feature-unit"] .pane--output')).toContainText(/ft|mi|\d/, { timeout: 10000 });
  expectClean(watch, "unit-converter");
});

test("runner: uuid generator returns a valid UUID", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseURL ?? "http://127.0.0.1:4173").origin });
  const result = await runToolUI(page, "uuid-generator", {});
  await expectReal(result, "uuid-generator");
  await page.locator('[data-qa="tool-output-actions"] button', { hasText: "Copy" }).click();
  const value = await page.evaluate(() => navigator.clipboard.readText());
  expect(value).toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i);
});

test("runner: random-number returns a numeric result", async ({ page }) => {
  const result = await runToolUI(page, "random-number", {});
  await expectReal(result, "random-number");
  expect(result.output).toMatch(/\d/);
});

test("runner: timer-free stopwatch reports a state", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/stopwatch/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="feature-stopwatch"]')).toBeVisible();
  await page.locator('[data-qa="feature-stopwatch"] button', { hasText: "Start" }).click();
  await page.waitForTimeout(150);
  await page.locator('[data-qa="feature-stopwatch"] button', { hasText: "Lap" }).click();
  await expect(page.locator('[data-qa="feature-stopwatch"] table')).toBeVisible();
  await page.locator('[data-qa="feature-stopwatch"] button', { hasText: "Save summary" }).click();
  await expect(page.locator('[data-qa="feature-stopwatch"] pre.preview')).toBeVisible({ timeout: 10000 });
  expectClean(watch, "stopwatch");
});

test("runner: regex-tester highlights matches and runs pattern library", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/regex-tester/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".dsh-feature-regex")).toBeVisible();
  await page.locator(".dsh-feature-toolbar button", { hasText: "Run" }).click();
  await expect(page.locator(".dsh-feature-regex")).toContainText(/matches/i, { timeout: 10000 });
  expectClean(watch, "regex-tester");
});

test("runner: invoice-generator renders live preview and builds PDF", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/invoice-generator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".invoice-generator")).toBeVisible();
  await page.locator(".invoice-generator button", { hasText: /Generate PDF/ }).click();
  await expect(page.locator(".invoice-generator button", { hasText: /Download PDF/ })).toBeEnabled({ timeout: 15000 });
  expectClean(watch, "invoice-generator");
});

test("runner: gradient-generator previews presets and copies CSS", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/gradient-generator/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".background-generator")).toBeVisible();
  await page.locator(".background-generator button", { hasText: "Generate" }).click();
  await expect(page.locator(".background-generator pre")).toContainText(/gradient/i, { timeout: 10000 });
  expectClean(watch, "gradient-generator");
});

test("runner: keyboard-tester captures live key presses", async ({ page }) => {
  const watch = watchErrors(page);
  await page.goto("/tools/keyboard-tester/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".dsh-feature-keyboard")).toBeVisible();
  await page.keyboard.press("KeyA");
  await expect(page.locator(".dsh-feature-keyboard")).toContainText(/KeyA/);
  expectClean(watch, "keyboard-tester");
});
