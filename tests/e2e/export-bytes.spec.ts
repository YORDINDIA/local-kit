import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { QA, formatMismatch, runTool, sampleFor, type ToolInput } from "./export-helpers";

// Byte-level export checks for every pair in fixtures/export-expectations.json.
// Hand-maintained. Edit this file directly.
// Each byte check pushes a "reached" annotation first, so a setup failure cannot pass as a byte failure.
// Known bugs: test.fail with a reason. No generic row is known-bad/byte, so the file has no test.fail. Product gaps before the byte check: test.skip with the evidence.
// Blocked entries: test.skip with a reason.

async function openExportItem(page: Page, format: string): Promise<Locator> {
  await page.locator(QA.exportButton).first().click();
  // File items come first in the menu and carry the same data-format. The format item is last.
  const item = page.locator(QA.exportItem(format)).last();
  await expect(item, `export menu item data-format=${format}`).toBeVisible({ timeout: 10000 });
  return item;
}

async function downloadItem(page: Page, item: Locator): Promise<Buffer> {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
  const path = await download.path();
  if (!path) throw new Error("Download produced no file path");
  return readFileSync(path);
}

// PDF date mask for run-to-run compare. Inflates Flate streams, then blanks the
// /CreationDate and /ModDate values with same-length zeros. Used only for comparison; saved bytes are not changed.
function inflatedText(buf: Buffer): string {
  const s = buf.toString("latin1");
  let out = "";
  let last = 0;
  const re = /(?<!end)stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const start = m.index + m[0].length;
    const end = s.indexOf("endstream", start);
    if (end < 0) break;
    out += s.slice(last, start);
    const body = s.slice(start, end);
    try {
      out += inflateSync(Buffer.from(body, "latin1")).toString("latin1");
    } catch {
      out += body;
    }
    last = end;
    re.lastIndex = end;
  }
  return out + s.slice(last);
}

function maskPdfDates(buf: Buffer): Buffer {
  const text = inflatedText(buf).replace(/\/(CreationDate|ModDate)\s*\(D:[^)]*\)/g, (m) => m.replace(/\(D:[^)]*\)/, (p) => "(" + "0".repeat(p.length - 2) + ")"));
  return Buffer.from(text, "latin1");
}

function maskedDigest(buf: Buffer): string {
  return createHash("sha1").update(maskPdfDates(buf)).digest("hex");
}

function pdfDateFieldCount(buf: Buffer): number {
  return (inflatedText(buf).match(/\/(CreationDate|ModDate)\s*\(D:/g) ?? []).length;
}

// entry: screenshot-studio/png (known-bad/byte)
test("screenshot-studio -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "screenshot-studio", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "screenshot-studio", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-convert/png (known-bad/byte)
test("image-convert -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-convert", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-convert", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-resize/png (known-bad/byte)
test("image-resize -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-resize", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-resize", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-images/png (known-bad/byte)
test("pdf-to-images -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-images/jpeg (ok/byte): declared pair, not in the baseline matrix
test("pdf-to-images -> jpeg", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: images-to-pdf/pdf (known-bad/byte)
test("images-to-pdf -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "images-to-pdf", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "images-to-pdf", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: image-crop/png (known-bad/byte)
test("image-crop -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-crop", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-crop", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-rotate/png (known-bad/byte)
test("image-rotate -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-rotate", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-rotate", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-resize/png (known-bad/byte)
test("batch-resize -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-resize", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, {"files":["sample.png"],"options":{"width":64}});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-resize/zip (ok/byte): declared pair, not in the baseline matrix
test("batch-resize -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-resize", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "batch-resize", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: batch-convert/zip (ok/byte): declared pair, not in the baseline matrix
test("batch-convert -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-convert", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "batch-convert", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: image-redact/png (ok/byte): four controls (x, y, width, height) define the region
test("image-redact -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-redact", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-redact", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-pixelate/png (known-bad/byte)
test("image-pixelate -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-pixelate", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-pixelate", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-split/png (known-bad/byte)
test("image-split -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-split", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-split", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-combine/png (known-bad/byte)
test("image-combine -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-combine", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "image-combine", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: contact-sheet/png (known-bad/byte)
test("contact-sheet -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "contact-sheet", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "contact-sheet", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: color-extractor/png (known-bad/byte)
test("color-extractor -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "color-extractor", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "color-extractor", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-palette/png (known-bad/byte)
test("image-palette -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-palette", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-palette", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-watermark/png (ok/byte): Input and options set through UI controls.
test("image-watermark -> png", async ({ page }, testInfo) => {
  const tool = { id: "image-watermark", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.png"], options: {"text":"Hello"} });
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: image-filters/png (known-bad/byte)
test("image-filters -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-filters", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-filters", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-effects/png (ok/byte): Input and options set through UI controls.
test("image-effects -> png", async ({ page }, testInfo) => {
  const tool = { id: "image-effects", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: grayscale-image/png (known-bad/byte)
test("grayscale-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "grayscale-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "grayscale-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: sepia-filter/png (known-bad/byte)
test("sepia-filter -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "sepia-filter", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "sepia-filter", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: invert-image/png (known-bad/byte)
test("invert-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "invert-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "invert-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: duotone-generator/png (known-bad/byte)
test("duotone-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "duotone-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "duotone-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: posterize-image/png (known-bad/byte)
test("posterize-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "posterize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "posterize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: threshold-image/png (known-bad/byte)
test("threshold-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "threshold-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "threshold-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: emboss-image/png (known-bad/byte)
test("emboss-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "emboss-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "emboss-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: edge-detection/png (known-bad/byte)
test("edge-detection -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "edge-detection", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "edge-detection", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: photo-to-sketch/png (known-bad/byte)
test("photo-to-sketch -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "photo-to-sketch", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "photo-to-sketch", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: halftone-generator/png (known-bad/byte)
test("halftone-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "halftone-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "halftone-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pixel-art-maker/png (known-bad/byte)
test("pixel-art-maker -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "pixel-art-maker", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "pixel-art-maker", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: colorize-image/png (known-bad/byte)
test("colorize-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "colorize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "colorize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: vignette-effect/png (known-bad/byte)
test("vignette-effect -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "vignette-effect", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "vignette-effect", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: film-grain/png (known-bad/byte)
test("film-grain -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "film-grain", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "film-grain", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: blur-image/png (known-bad/byte)
test("blur-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "blur-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "blur-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: sharpen-image/png (known-bad/byte)
test("sharpen-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "sharpen-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "sharpen-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: gamma-correction/png (known-bad/byte)
test("gamma-correction -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "gamma-correction", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "gamma-correction", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: hue-shift/png (known-bad/byte)
test("hue-shift -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "hue-shift", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "hue-shift", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: solarize-image/png (known-bad/byte)
test("solarize-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "solarize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "solarize-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-color-blindness/png (known-bad/byte)
test("image-color-blindness -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-color-blindness", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-color-blindness", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-viewer/html (ok/byte): declared pair, not in the baseline matrix
test("image-viewer -> html", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-viewer", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-viewer", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "html");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("html", await downloadItem(page, item))).toBeNull();
});

// entry: image-transform/png (known-bad/byte)
test("image-transform -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-transform", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-transform", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-transform/zip (ok/byte): ZIP appears for two or more inputs.
test("image-transform -> zip", async ({ page }, testInfo) => {
  const tool = { id: "image-transform", input: "files", accepts: ["image/*"], multiple: true } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: image-flip/png (known-bad/byte)
test("image-flip -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-flip", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-flip", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-rotate/png (known-bad/byte)
test("batch-rotate -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-rotate", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, {"files":["sample.png"]});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-rotate/zip (ok/byte): declared pair, not in the baseline matrix
test("batch-rotate -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-rotate", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "batch-rotate", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: batch-crop/png (known-bad/byte)
test("batch-crop -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-crop", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, {"files":["sample.png"]});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-crop/zip (ok/byte): declared pair, not in the baseline matrix
test("batch-crop -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-crop", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "batch-crop", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: image-border/png (known-bad/byte)
test("image-border -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-border", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-border", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: rounded-corners/png (known-bad/byte)
test("rounded-corners -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "rounded-corners", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "rounded-corners", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: circle-crop/png (known-bad/byte)
test("circle-crop -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "circle-crop", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "circle-crop", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: screenshot-stitch-vertical/png (known-bad/byte)
test("screenshot-stitch-vertical -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "screenshot-stitch-vertical", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "screenshot-stitch-vertical", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: screenshot-stitch-horizontal/png (known-bad/byte)
test("screenshot-stitch-horizontal -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "screenshot-stitch-horizontal", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "screenshot-stitch-horizontal", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: browser-mockup/png (known-bad/byte)
test("browser-mockup -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "browser-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "browser-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: macos-window-frame/png (known-bad/byte)
test("macos-window-frame -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "macos-window-frame", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "macos-window-frame", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: windows-window-frame/png (known-bad/byte)
test("windows-window-frame -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "windows-window-frame", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "windows-window-frame", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: phone-mockup/png (known-bad/byte)
test("phone-mockup -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "phone-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "phone-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: laptop-mockup/png (known-bad/byte)
test("laptop-mockup -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "laptop-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "laptop-mockup", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: jpg-to-png/png (known-bad/byte)
test("jpg-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "jpg-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "jpg-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: png-to-jpg/jpeg (known-bad/byte)
test("png-to-jpg -> jpeg", async ({ page }, testInfo) => {
  await runTool(page, { id: "png-to-jpg", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "png-to-jpg", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: jpg-to-webp/webp (known-bad/byte)
test("jpg-to-webp -> webp", async ({ page }, testInfo) => {
  await runTool(page, { id: "jpg-to-webp", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "jpg-to-webp", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webp");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webp", await downloadItem(page, item))).toBeNull();
});

// entry: png-to-webp/webp (known-bad/byte)
test("png-to-webp -> webp", async ({ page }, testInfo) => {
  await runTool(page, { id: "png-to-webp", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "png-to-webp", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webp");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webp", await downloadItem(page, item))).toBeNull();
});

// entry: webp-to-jpg/jpeg (known-bad/byte)
test("webp-to-jpg -> jpeg", async ({ page }, testInfo) => {
  await runTool(page, { id: "webp-to-jpg", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "webp-to-jpg", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: webp-to-png/png (known-bad/byte)
test("webp-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "webp-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "webp-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: avif-to-jpg/jpeg (ok/byte): Input and options set through UI controls.
test("avif-to-jpg -> jpeg", async ({ page }, testInfo) => {
  const tool = { id: "avif-to-jpg", input: "file", accepts: ["image/avif"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample-input.avif"], options: {} });
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("jpeg", bytes)).toBeNull();
});

// entry: avif-to-png/png (ok/byte): Input and options set through UI controls.
test("avif-to-png -> png", async ({ page }, testInfo) => {
  const tool = { id: "avif-to-png", input: "file", accepts: ["image/avif"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample-input.avif"], options: {} });
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: bmp-to-png/png (known-bad/byte)
test("bmp-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "bmp-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "bmp-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: gif-to-png/png (known-bad/byte)
test("gif-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "gif-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "gif-to-png", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: gif-maker/gif (ok/byte): declared pair, not in the baseline matrix
test("gif-maker -> gif", async ({ page }, testInfo) => {
  await runTool(page, { id: "gif-maker", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "gif-maker", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "gif");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("gif", await downloadItem(page, item))).toBeNull();
});

// entry: favicon-generator/png (known-bad/byte)
test("favicon-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "favicon-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "favicon-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: text-favicon/ico (known-bad/byte)
test("text-favicon -> ico", async ({ page }, testInfo) => {
  await runTool(page, { id: "text-favicon", input: "text", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "text-favicon", input: "text", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "ico");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("ico", await downloadItem(page, item))).toBeNull();
});

// entry: text-favicon/png (known-bad/byte)
test("text-favicon -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "text-favicon", input: "text", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "text-favicon", input: "text", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: image-to-ico/ico (known-bad/byte)
test("image-to-ico -> ico", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-to-ico", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-to-ico", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "ico");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("ico", await downloadItem(page, item))).toBeNull();
});

// entry: image-to-ico/png (known-bad/byte)
test("image-to-ico -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-to-ico", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-to-ico", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: app-icon-generator/png (known-bad/byte)
test("app-icon-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "app-icon-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "app-icon-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: remove-background/png (known-bad/byte)
test("remove-background -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "remove-background", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "remove-background", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: remove-white-background/png (known-bad/byte)
test("remove-white-background -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "remove-white-background", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "remove-white-background", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: signature-extractor/png (known-bad/byte)
test("signature-extractor -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "signature-extractor", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "signature-extractor", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: green-screen-remover/png (known-bad/byte)
test("green-screen-remover -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "green-screen-remover", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "green-screen-remover", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: meme-generator/png (ok/byte): Input and options set through UI controls.
test("meme-generator -> png", async ({ page }, testInfo) => {
  const tool = { id: "meme-generator", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.png"], options: {"topText":"TOP","bottomText":"BOTTOM"} });
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: add-caption/png (ok/byte): Input and options set through UI controls.
test("add-caption -> png", async ({ page }, testInfo) => {
  const tool = { id: "add-caption", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.png"], options: {"caption":"Hello"} });
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: add-text-to-image/png (ok/byte): Input and options set through UI controls.
test("add-text-to-image -> png", async ({ page }, testInfo) => {
  const tool = { id: "add-text-to-image", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.png"], options: {"text":"Hello"} });
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("png", bytes)).toBeNull();
});

// entry: image-to-ascii/html (ok/byte): declared pair, not in the baseline matrix
test("image-to-ascii -> html", async ({ page }, testInfo) => {
  await runTool(page, { id: "image-to-ascii", input: "file", accepts: ["image/*"], multiple: false } as ToolInput, sampleFor({ id: "image-to-ascii", input: "file", accepts: ["image/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "html");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("html", await downloadItem(page, item))).toBeNull();
});

// entry: sprite-sheet-generator/png (known-bad/byte)
test("sprite-sheet-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "sprite-sheet-generator", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "sprite-sheet-generator", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: placeholder-image/png (known-bad/byte)
test("placeholder-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "placeholder-image", input: "none", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "placeholder-image", input: "none", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-images/png (known-bad/byte)
test("batch-images -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-images", input: "folder", accepts: ["*/*"], multiple: true } as ToolInput, sampleFor({ id: "batch-images", input: "folder", accepts: ["*/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: batch-images/jpeg (ok/byte): declared pair, not in the baseline matrix
test("batch-images -> jpeg", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-images", input: "folder", accepts: ["*/*"], multiple: true } as ToolInput, {"files":["sample.png"]});
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: batch-images/webp (ok/byte): declared pair, not in the baseline matrix
test("batch-images -> webp", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-images", input: "folder", accepts: ["*/*"], multiple: true } as ToolInput, {"files":["sample.png"]});
  const item = await openExportItem(page, "webp");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webp", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-images/png (known-bad/byte)
test("pdf-images -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, {"files":["template-embedded-image.pdf"]});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-images/zip (ok/byte): declared pair, not in the baseline matrix
test("pdf-images -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, {"files":["pdf-two-images.pdf"]});
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: svg-to-png/png (known-bad/byte)
test("svg-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "svg-to-png", input: "file", accepts: ["image/svg+xml",".svg"], multiple: false } as ToolInput, sampleFor({ id: "svg-to-png", input: "file", accepts: ["image/svg+xml",".svg"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});


// entry: gif-frames/png (known-bad/byte)
test("gif-frames -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "gif-frames", input: "file", accepts: ["image/gif"], multiple: false } as ToolInput, {"files":["sample-one-frame.gif"]});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: gif-frames/zip (ok/byte): declared pair, not in the baseline matrix
test("gif-frames -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "gif-frames", input: "file", accepts: ["image/gif"], multiple: false } as ToolInput, {"files":["sample.gif"]});
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-compress/pdf (known-bad/byte)
test("pdf-compress -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-compress", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-compress", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-merge/pdf (known-bad/byte)
test("pdf-merge -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-merge", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput, sampleFor({ id: "pdf-merge", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-split/pdf (known-bad/byte)
test("pdf-split -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-split", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-split", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-unlock/pdf (known-bad/byte)
test("pdf-unlock -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-unlock", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-unlock", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-extract/pdf (known-bad/byte)
test("pdf-extract -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-extract", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-extract", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-delete-pages/pdf (known-bad/byte)
test("pdf-delete-pages -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-delete-pages", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-delete-pages", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-reorder/pdf (known-bad/byte)
test("pdf-reorder -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-reorder", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-reorder", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-rotate/pdf (known-bad/byte)
test("pdf-rotate -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-rotate", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-rotate", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-duplicate/pdf (known-bad/byte)
test("pdf-duplicate -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-duplicate", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-duplicate", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-reverse/pdf (known-bad/byte)
test("pdf-reverse -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-reverse", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-reverse", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-annotate/pdf (ok/byte): Input and options set through UI controls.
test("pdf-annotate -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-annotate", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.pdf"], options: {"text":"Note"} });
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("pdf", bytes)).toBeNull();
});

// entry: pdf-sign/pdf (ok/byte): Input and options set through UI controls.
test("pdf-sign -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-sign", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.pdf"], options: {"name":"Saksham"} });
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("pdf", bytes)).toBeNull();
});

// entry: pdf-remove-metadata/pdf (known-bad/byte)
test("pdf-remove-metadata -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-remove-metadata", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-remove-metadata", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-watermark/pdf (known-bad/byte)
test("pdf-watermark -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-watermark", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-watermark", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-screenshot/png (known-bad/byte)
test("pdf-screenshot -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-screenshot", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-screenshot", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-delete-blank/pdf (known-bad/byte)
test("pdf-delete-blank -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-delete-blank", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-delete-blank", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-header-footer/pdf (known-bad/byte)
test("pdf-header-footer -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-header-footer", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-header-footer", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-add-date/pdf (known-bad/byte)
test("pdf-add-date -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-add-date", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-add-date", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-bates/pdf (known-bad/byte)
test("pdf-bates -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-bates", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-bates", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: text-to-pdf/pdf (known-bad/byte)
test("text-to-pdf -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "text-to-pdf", input: "text", accepts: [".txt",".md"], multiple: false } as ToolInput, sampleFor({ id: "text-to-pdf", input: "text", accepts: [".txt",".md"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: markdown-to-pdf/pdf (known-bad/byte)
test("markdown-to-pdf -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "markdown-to-pdf", input: "text", accepts: [".txt",".md"], multiple: false } as ToolInput, sampleFor({ id: "markdown-to-pdf", input: "text", accepts: [".txt",".md"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: docx-to-pdf/pdf (ok/byte): Minimal test-only docx fixture; Files tab drives the file input. Two runs must match.
test("docx-to-pdf -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "docx-to-pdf", input: "files", accepts: [".docx"], multiple: false } as ToolInput;
  const runs: Buffer[] = [];
  // Freeze the page clock: real time changes PDF date digits, which shifts compressed lengths and xref offsets.
  await page.clock.setFixedTime(new Date("2026-12-05T10:00:00Z"));
  for (let n = 0; n < 2; n += 1) {
    await runTool(page, tool, { files: ["sample-input.docx"] });
    const item = await openExportItem(page, "pdf");
    if (n === 0) testInfo.annotations.push({ type: "reached", description: "byte-check" });
    runs.push(await downloadItem(page, item));
  }
  expect(formatMismatch("pdf", runs[0])).toBeNull();
  testInfo.annotations.push({ type: "pdf-date-fields", description: String(pdfDateFieldCount(runs[0])) });
  expect(maskedDigest(runs[1]), "two runs give the same bytes after date mask").toBe(maskedDigest(runs[0]));
});

// entry: pptx-to-pdf/pdf (ok/byte): Minimal test-only pptx fixture; Files tab drives the file input. Two runs must match.
test("pptx-to-pdf -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pptx-to-pdf", input: "files", accepts: [".pptx"], multiple: false } as ToolInput;
  const runs: Buffer[] = [];
  // Freeze the page clock: real time changes PDF date digits, which shifts compressed lengths and xref offsets.
  await page.clock.setFixedTime(new Date("2026-12-05T10:00:00Z"));
  for (let n = 0; n < 2; n += 1) {
    await runTool(page, tool, { files: ["sample-input.pptx"] });
    const item = await openExportItem(page, "pdf");
    if (n === 0) testInfo.annotations.push({ type: "reached", description: "byte-check" });
    runs.push(await downloadItem(page, item));
  }
  expect(formatMismatch("pdf", runs[0])).toBeNull();
  testInfo.annotations.push({ type: "pdf-date-fields", description: String(pdfDateFieldCount(runs[0])) });
  expect(maskedDigest(runs[1]), "two runs give the same bytes after date mask").toBe(maskedDigest(runs[0]));
});

// entry: html-to-pdf/pdf (known-bad/byte)
test("html-to-pdf -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "html-to-pdf", input: "text", accepts: [".html",".htm"], multiple: false } as ToolInput, sampleFor({ id: "html-to-pdf", input: "text", accepts: [".html",".htm"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-html/html (known-bad/byte)
test("pdf-to-html -> html", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-html", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-html", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "html");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("html", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-presentation/html (ok/byte): open item
test("pdf-presentation -> html", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-presentation", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-presentation", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "html");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("html", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-webp/webp (known-bad/byte)
test("pdf-to-webp -> webp", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-webp", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-webp", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webp");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webp", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-jpg/jpeg (known-bad/byte)
test("pdf-to-jpg -> jpeg", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-jpg", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-jpg", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-to-png/png (known-bad/byte)
test("pdf-to-png -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-to-png", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-to-png", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-extract-odd-even/pdf (known-bad/byte)
test("pdf-extract-odd-even -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-extract-odd-even", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-extract-odd-even", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-protect/pdf (ok/byte): Input and options set through UI controls.
test("pdf-protect -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-protect", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.pdf"], options: {"password":"secret123"} });
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("pdf", bytes)).toBeNull();
  expect(bytes.toString("latin1"), "PDF encryption dictionary (/Encrypt) present").toContain("/Encrypt");
});

// entry: pdf-change-password/pdf (ok/byte): Input and options set through UI controls.
test("pdf-change-password -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-change-password", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.pdf"], options: {"password":"new12345"} });
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("pdf", bytes)).toBeNull();
  expect(bytes.toString("latin1"), "PDF encryption dictionary (/Encrypt) present").toContain("/Encrypt");
});

// entry: pdf-restrict/pdf (ok/byte): Input and options set through UI controls.
test("pdf-restrict -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-restrict", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.pdf"], options: {"ownerPassword":"owner123"} });
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("pdf", bytes)).toBeNull();
  expect(bytes.toString("latin1"), "PDF encryption dictionary (/Encrypt) present").toContain("/Encrypt");
});

// entry: pdf-n-up/pdf (known-bad/byte)
test("pdf-n-up -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-n-up", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput, sampleFor({ id: "pdf-n-up", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-booklet/pdf (known-bad/byte)
test("pdf-booklet -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-booklet", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput, sampleFor({ id: "pdf-booklet", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-crop/pdf (known-bad/byte)
test("pdf-crop -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-crop", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-crop", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-resize/pdf (known-bad/byte)
test("pdf-resize -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-resize", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-resize", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-margins/pdf (known-bad/byte)
test("pdf-margins -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-margins", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, sampleFor({ id: "pdf-margins", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-interleave/pdf (known-bad/byte)
test("pdf-interleave -> pdf", async ({ page }, testInfo) => {
  await runTool(page, { id: "pdf-interleave", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput, sampleFor({ id: "pdf-interleave", input: "files", accepts: ["application/pdf"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

// entry: html-playground/html (ok/byte): Full HTML document, Run, then Download.
test("html-playground -> html", async ({ page }, testInfo) => {
  await page.goto("/tools/html-playground/", { waitUntil: "domcontentloaded" });
  await page.locator("textarea").first().fill("<!doctype html><html><body><h1>Hi</h1></body></html>");
  await page.getByRole("button", { name: /^Run$/ }).first().click();
  const download = page.getByRole("button", { name: /^Download$/ }).first();
  await expect(download, "surface download control").toBeVisible({ timeout: 15000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
  expect(formatMismatch("html", readFileSync(await event.path()))).toBeNull();
});

// entry: css-playground/html (ok/byte): CSS typed, Run, then Download HTML.
test("css-playground -> html", async ({ page }, testInfo) => {
  await page.goto("/tools/css-playground/", { waitUntil: "domcontentloaded" });
  await page.locator("textarea").first().fill("h1{color:red}");
  await page.getByRole("button", { name: /^Run$/ }).first().click();
  const download = page.getByRole("button", { name: /^Download HTML$/ }).first();
  await expect(download, "surface download control").toBeVisible({ timeout: 15000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
  expect(formatMismatch("html", readFileSync(await event.path()))).toBeNull();
});

// entry: code-to-image/png (known-bad/byte)
test("code-to-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "code-to-image", input: "none", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "code-to-image", input: "none", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: og-image-maker/png (known-bad/byte)
test("og-image-maker -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "og-image-maker", input: "none", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "og-image-maker", input: "none", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: markdown-editor/html (ok/byte): Markdown typed, Run, then Download HTML.
test("markdown-editor -> html", async ({ page }, testInfo) => {
  await page.goto("/tools/markdown-editor/", { waitUntil: "domcontentloaded" });
  await page.locator("textarea").first().fill("# Hi");
  await page.getByRole("button", { name: /^Run$/ }).first().click();
  const download = page.getByRole("button", { name: /^Download HTML$/ }).first();
  await expect(download, "surface download control").toBeVisible({ timeout: 15000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
  expect(formatMismatch("html", readFileSync(await event.path()))).toBeNull();
});

// entry: markdown-preview/html (ok/byte): Sample, Run, then Download HTML.
test("markdown-preview -> html", async ({ page }, testInfo) => {
  await page.goto("/tools/markdown-preview/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Sample$/ }).first().click();
  await page.getByRole("button", { name: /^Run$/ }).first().click();
  const download = page.getByRole("button", { name: /^Download HTML$/ }).first();
  await expect(download, "surface download control").toBeVisible({ timeout: 15000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
  expect(formatMismatch("html", readFileSync(await event.path()))).toBeNull();
});

// entry: markdown-to-html/html (ok/byte): Sample, Run, then Download HTML.
test("markdown-to-html -> html", async ({ page }, testInfo) => {
  await page.goto("/tools/markdown-to-html/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Sample$/ }).first().click();
  await page.getByRole("button", { name: /^Run$/ }).first().click();
  const download = page.getByRole("button", { name: /^Download HTML$/ }).first();
  await expect(download, "surface download control").toBeVisible({ timeout: 15000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const [event] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), download.click()]);
  expect(formatMismatch("html", readFileSync(await event.path()))).toBeNull();
});

// entry: batch-rename/zip (ok/byte): declared pair, not in the baseline matrix
test("batch-rename -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "batch-rename", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "batch-rename", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: encrypt-file/blob (ok/byte): Menu item is data-format "enc" (sample.txt.enc). Header from crypto.ts:6.
test("encrypt-file -> blob", async ({ page }, testInfo) => {
  const tool = { id: "encrypt-file", input: "file", accepts: ["*/*"], multiple: false } as ToolInput;
  await runTool(page, tool, { files: ["sample.txt"], options: { password: "secret123" } });
  const item = await openExportItem(page, "enc");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("lk-encrypted", await downloadItem(page, item))).toBeNull();
});

// entry: decrypt-file/blob (ok/byte): Round trip: encrypt, then decrypt the downloaded bytes. Menu item is data-format "txt". Byte rule: sha1 equals sample.txt.
test("decrypt-file -> blob", async ({ page }, testInfo) => {
  const enc = { id: "encrypt-file", input: "file", accepts: ["*/*"], multiple: false } as ToolInput;
  await runTool(page, enc, { files: ["sample.txt"], options: { password: "secret123" } });
  const encrypted = await downloadItem(page, await openExportItem(page, "enc"));
  await page.goto("/tools/decrypt-file/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
  if (await page.locator(QA.tabFiles).count()) await page.locator(QA.tabFiles).first().click();
  await page.locator(QA.fileInput).first().setInputFiles([{ name: "sample.txt.enc", mimeType: "application/octet-stream", buffer: encrypted }]);
  await page.locator("#option-password").first().fill("secret123");
  await page.locator(QA.run).first().click();
  await expect(page.locator(QA.outputActions + ", " + QA.error).first()).toBeVisible({ timeout: 60000 });
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const plain = readFileSync("tests/e2e/fixtures/sample.txt");
  const out = await downloadItem(page, await openExportItem(page, "txt"));
  expect(createHash("sha1").update(out).digest("hex"), "sha1 equals plaintext sample").toBe(createHash("sha1").update(plain).digest("hex"));
});

// entry: barcode-generator/png (known-bad/byte)
test("barcode-generator -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "barcode-generator", input: "text", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "barcode-generator", input: "text", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: ean-barcode/png (known-bad/byte)
test("ean-barcode -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "ean-barcode", input: "text", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "ean-barcode", input: "text", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: upc-barcode/png (known-bad/byte)
test("upc-barcode -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "upc-barcode", input: "text", accepts: null, multiple: false } as ToolInput, sampleFor({ id: "upc-barcode", input: "text", accepts: null, multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: social-image-maker/png (known-bad/byte)
test("social-image-maker -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "social-image-maker", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "social-image-maker", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: social-image-resizer/png (known-bad/byte)
test("social-image-resizer -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "social-image-resizer", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "social-image-resizer", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: instagram-post-image/png (known-bad/byte)
test("instagram-post-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "instagram-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "instagram-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: instagram-story-image/png (known-bad/byte)
test("instagram-story-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "instagram-story-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "instagram-story-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: x-post-image/png (known-bad/byte)
test("x-post-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "x-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "x-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: x-header-image/png (known-bad/byte)
test("x-header-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "x-header-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "x-header-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: linkedin-post-image/png (known-bad/byte)
test("linkedin-post-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "linkedin-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "linkedin-post-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: linkedin-banner-image/png (known-bad/byte)
test("linkedin-banner-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "linkedin-banner-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "linkedin-banner-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: youtube-thumbnail-image/png (known-bad/byte)
test("youtube-thumbnail-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "youtube-thumbnail-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "youtube-thumbnail-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: youtube-banner-image/png (known-bad/byte)
test("youtube-banner-image -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "youtube-banner-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "youtube-banner-image", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: profile-picture-maker/png (known-bad/byte)
test("profile-picture-maker -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "profile-picture-maker", input: "file", accepts: ["*/*"], multiple: false } as ToolInput, sampleFor({ id: "profile-picture-maker", input: "file", accepts: ["*/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: audio-trimmer/wav (known-bad/byte)
test("audio-trimmer -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-trimmer", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-trimmer", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: video-frames/png (ok/byte): declared pair, not in the baseline matrix
test("video-frames -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-frames", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, {"files":["sample.webm"],"options":{"start":1}});
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: video-frames/zip (ok/byte): declared pair, not in the baseline matrix
test("video-frames -> zip", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-frames", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-frames", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "zip");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("zip", await downloadItem(page, item))).toBeNull();
});

// entry: video-trim/webm (known-bad/byte)
test("video-trim -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-trim", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-trim", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: audio-waveform/png (ok/byte): declared pair, not in the baseline matrix
test("audio-waveform -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-waveform", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-waveform", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: video-thumbnails/png (ok/byte): declared pair, not in the baseline matrix
test("video-thumbnails -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-thumbnails", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-thumbnails", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: video-to-gif/gif (ok/byte): declared pair, not in the baseline matrix
test("video-to-gif -> gif", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-to-gif", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-to-gif", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "gif");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("gif", await downloadItem(page, item))).toBeNull();
});

// entry: audio-spectrogram/png (ok/byte): declared pair, not in the baseline matrix
test("audio-spectrogram -> png", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-spectrogram", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-spectrogram", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: extract-audio/wav (known-bad/byte)
test("extract-audio -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "extract-audio", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "extract-audio", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-volume/wav (known-bad/byte)
test("audio-volume -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-volume", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-volume", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-fade/wav (known-bad/byte)
test("audio-fade -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-fade", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-fade", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: video-crop/webm (known-bad/byte)
test("video-crop -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-crop", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-crop", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: video-compress/webm (known-bad/byte)
test("video-compress -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-compress", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-compress", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: video-resize/webm (known-bad/byte)
test("video-resize -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-resize", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-resize", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: mute-video/webm (known-bad/byte)
test("mute-video -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "mute-video", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "mute-video", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: gif-maker-media/gif (known-bad/byte)
test("gif-maker-media -> gif", async ({ page }, testInfo) => {
  await runTool(page, { id: "gif-maker-media", input: "files", accepts: ["image/*"], multiple: true } as ToolInput, sampleFor({ id: "gif-maker-media", input: "files", accepts: ["image/*"], multiple: true } as ToolInput));
  const item = await openExportItem(page, "gif");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("gif", await downloadItem(page, item))).toBeNull();
});

// entry: audio-speed/wav (known-bad/byte)
test("audio-speed -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-speed", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-speed", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-tempo/wav (known-bad/byte)
test("audio-tempo -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-tempo", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-tempo", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-pitch/wav (known-bad/byte)
test("audio-pitch -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-pitch", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-pitch", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: reverse-audio/wav (known-bad/byte)
test("reverse-audio -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "reverse-audio", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "reverse-audio", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: normalize-audio/wav (known-bad/byte)
test("normalize-audio -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "normalize-audio", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "normalize-audio", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: remove-silence/wav (known-bad/byte)
test("remove-silence -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "remove-silence", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "remove-silence", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: stereo-to-mono/wav (known-bad/byte)
test("stereo-to-mono -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "stereo-to-mono", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "stereo-to-mono", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-converter/wav (known-bad/byte)
test("audio-converter -> wav", async ({ page }, testInfo) => {
  await runTool(page, { id: "audio-converter", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput, sampleFor({ id: "audio-converter", input: "file", accepts: ["audio/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("wav", await downloadItem(page, item))).toBeNull();
});

// entry: audio-joiner/wav (ok/byte): Input and options set through UI controls.
test("audio-joiner -> wav", async ({ page }, testInfo) => {
  const tool = { id: "audio-joiner", input: "files", accepts: ["audio/*"], multiple: true } as ToolInput;
  await runTool(page, tool, { files: ["sample.wav","sample.wav"], options: {} });
  const item = await openExportItem(page, "wav");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(formatMismatch("wav", bytes)).toBeNull();
});

// entry: video-rotate/webm (known-bad/byte)
test("video-rotate -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-rotate", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-rotate", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: video-speed/webm (known-bad/byte)
test("video-speed -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-speed", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-speed", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: video-converter/webm (known-bad/byte)
test("video-converter -> webm", async ({ page }, testInfo) => {
  await runTool(page, { id: "video-converter", input: "file", accepts: ["video/*"], multiple: false } as ToolInput, sampleFor({ id: "video-converter", input: "file", accepts: ["video/*"], multiple: false } as ToolInput));
  const item = await openExportItem(page, "webm");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("webm", await downloadItem(page, item))).toBeNull();
});

// entry: video-frames/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-frames -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-trim/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-trim -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-inspector/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-inspector -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-thumbnails/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-thumbnails -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-to-gif/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-to-gif -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-crop/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-crop -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-compress/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-compress -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-resize/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-resize -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: mute-video/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("mute-video -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-rotate/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-rotate -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-speed/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-speed -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// entry: video-converter/mp4 (blocked/byte): MP4 hidden until a Firefox gate is approved.
test("video-converter -> mp4", async () => {
  test.skip(true, "MP4 hidden until a Firefox gate is approved");
});

// pdf-images with no embedded raster image: notice, no export
test("pdf-images without an embedded image shows the notice and no export", async ({ page }) => {
  await runTool(page, { id: "pdf-images", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput, { files: ["sample.pdf"] });
  await expect(page.locator(QA.output).first()).toContainText("No embedded raster images were found in this PDF.");
  await expect(page.locator(QA.exportButton)).toHaveCount(0);
});

// entry: remove-metadata/jpeg (ok/byte).
test("remove-metadata -> jpeg", async ({ page }, testInfo) => {
  const tool = { id: "remove-metadata", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "jpeg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("jpeg", await downloadItem(page, item))).toBeNull();
});

// entry: remove-metadata/png (ok/byte). Same check as p4r-export-bytes.spec.ts.
test("remove-metadata -> png", async ({ page }, testInfo) => {
  const tool = { id: "remove-metadata", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

// entry: pdf-page-numbers/pdf (ok/byte): copied from p4r-export-bytes.spec.ts so this run covers the row.
test("pdf-page-numbers -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-page-numbers", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});
