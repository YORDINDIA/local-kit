import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { QA, runTool, sampleFor, type ToolInput } from "./export-helpers";
import { textProblem, type TextFormat } from "./helpers/text-rules";

// Byte checks for every non-surface txt, json, csv, md, and svg pair in fixtures/export-text-expectations.json.
// Hand-maintained. Edit this file directly.
// Rules live in helpers/text-rules.ts. No test.fail. Rows that cannot run are test.skip with the evidence.

async function openExportItem(page: Page, format: string): Promise<Locator> {
  await page.locator(QA.exportButton).first().click();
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

// entry: image-metadata/json (images)
test("image-metadata -> json", async ({ page }, testInfo) => {
  const tool = {"id":"image-metadata","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: image-dimensions/json (images)
test("image-dimensions -> json", async ({ page }, testInfo) => {
  const tool = {"id":"image-dimensions","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: image-to-ascii/txt (images)
test("image-to-ascii -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"image-to-ascii","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: image-to-base64/txt (images)
test("image-to-base64 -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"image-to-base64","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-to-text/txt (pdf)
test("pdf-to-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-to-text","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-inspector/json (pdf)
test("pdf-inspector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-inspector","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-size-analyzer/txt (pdf)
test("pdf-size-analyzer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-size-analyzer","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-size-analyzer/json (pdf)
test("pdf-size-analyzer -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-size-analyzer","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-structure/json (pdf)
test("pdf-structure -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-structure","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-page-counter/json (pdf)
test("pdf-page-counter -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-page-counter","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-page-dimensions/json (pdf)
test("pdf-page-dimensions -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-page-dimensions","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-version/json (pdf)
test("pdf-version -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-version","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-fonts/json (pdf)
test("pdf-fonts -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-fonts","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-attachments/json (pdf)
test("pdf-attachments -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-attachments","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-color-space/json (pdf)
test("pdf-color-space -> json", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-color-space","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: pdf-word-counter/txt (pdf)
test("pdf-word-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"pdf-word-counter","input":"file","accepts":["application/pdf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: mock-data-generator/csv (data)
test("mock-data-generator -> csv", async ({ page }, testInfo) => {
  const tool = {"id":"mock-data-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "csv");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "csv" as TextFormat, bytes)).toBeNull();
});

// entry: mock-data-generator/json (data)
test("mock-data-generator -> json", async ({ page }, testInfo) => {
  const tool = {"id":"mock-data-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: statistics-calculator/json (data)
test("statistics-calculator -> json", async ({ page }, testInfo) => {
  const tool = {"id":"statistics-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: statistics-calculator/csv (data)
test("statistics-calculator -> csv", async ({ page }, testInfo) => {
  const tool = {"id":"statistics-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "csv");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "csv" as TextFormat, bytes)).toBeNull();
});

// entry: standard-deviation/json (data)
test("standard-deviation -> json", async ({ page }, testInfo) => {
  const tool = {"id":"standard-deviation","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: standard-deviation/csv (data)
test("standard-deviation -> csv", async ({ page }, testInfo) => {
  const tool = {"id":"standard-deviation","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "csv");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "csv" as TextFormat, bytes)).toBeNull();
});

// entry: percentile-calculator/json (data)
test("percentile-calculator -> json", async ({ page }, testInfo) => {
  const tool = {"id":"percentile-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: percentile-calculator/csv (data)
test("percentile-calculator -> csv", async ({ page }, testInfo) => {
  const tool = {"id":"percentile-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "csv");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "csv" as TextFormat, bytes)).toBeNull();
});

// entry: mock-csv/csv (data)
test("mock-csv -> csv", async ({ page }, testInfo) => {
  const tool = {"id":"mock-csv","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "csv");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "csv" as TextFormat, bytes)).toBeNull();
});

// entry: mock-csv/json (data)
test("mock-csv -> json", async ({ page }, testInfo) => {
  const tool = {"id":"mock-csv","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: jwt-decoder/txt (developer)
test("jwt-decoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"jwt-decoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: uuid-generator/txt (developer)
test("uuid-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"uuid-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: base64/txt (developer)
test("base64 -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"base64","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: timestamp-converter/txt (developer)
test("timestamp-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"timestamp-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: color-tools/txt (developer)
test("color-tools -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"color-tools","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: contrast-checker/txt (developer)
test("contrast-checker -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"contrast-checker","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: url-cleaner/txt (developer)
test("url-cleaner -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"url-cleaner","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"https://github.com/local-kit/kit?utm_source=news&utm_medium=email&id=7"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: base64-decode/txt (developer)
test("base64-decode -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"base64-decode","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"SGVsbG8gZnJvbSBsb2NhbC5raXQu"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: url-encoder/txt (developer)
test("url-encoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"url-encoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: url-decoder/txt (developer)
test("url-decoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"url-decoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: html-entities/txt (developer)
test("html-entities -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"html-entities","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: html-decode/txt (developer)
test("html-decode -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"html-decode","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: hash-generator/txt (developer)
test("hash-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"hash-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: nanoid-generator/txt (developer)
test("nanoid-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"nanoid-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sql-formatter/txt (developer)
test("sql-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sql-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sql-minifier/txt (developer)
test("sql-minifier -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sql-minifier","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: yaml-formatter/txt (developer)
test("yaml-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"yaml-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: xml-formatter/txt (developer)
test("xml-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"xml-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: xml-validator/txt (developer)
test("xml-validator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"xml-validator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: cron-helper/txt (developer)
test("cron-helper -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"cron-helper","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"0 9 * * 1-5"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: http-status/txt (developer)
test("http-status -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"http-status","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: mime-lookup/txt (developer)
test("mime-lookup -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"mime-lookup","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: hex-encoder/txt (developer)
test("hex-encoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"hex-encoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: hex-decoder/txt (developer)
test("hex-decoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"hex-decoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"48656c6c6f2c206c6f63616c2e6b6974"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: binary-converter/txt (developer)
test("binary-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"binary-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: ascii-converter/txt (developer)
test("ascii-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"ascii-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: octal-converter/txt (developer)
test("octal-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"octal-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: unicode-converter/txt (developer)
test("unicode-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"unicode-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: code-point-converter/txt (developer)
test("code-point-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"code-point-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: base32-encoder/txt (developer)
test("base32-encoder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"base32-encoder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: rot13/txt (developer)
test("rot13 -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"rot13","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: morse-code/txt (developer)
test("morse-code -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"morse-code","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: unicode-inspector/txt (developer)
test("unicode-inspector -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"unicode-inspector","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: url-parser/txt (developer)
test("url-parser -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"url-parser","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"https://github.com/local-kit/kit?utm_source=news&utm_medium=email&id=7"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: utm-cleaner/txt (developer)
test("utm-cleaner -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"utm-cleaner","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"https://github.com/local-kit/kit?utm_source=news&utm_medium=email&id=7"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: query-string-parser/txt (developer)
test("query-string-parser -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"query-string-parser","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: http-client/json (developer)
test("http-client -> json", async ({ page }, testInfo) => {
  const tool = {"id":"http-client","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: curl-converter/txt (developer)
test("curl-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"curl-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"curl https://example.com/api -H 'Accept: application/json'"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: curl-generator/txt (developer)
test("curl-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"curl-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: fetch-generator/txt (developer)
test("fetch-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"fetch-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: axios-generator/txt (developer)
test("axios-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"axios-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: httpie-generator/txt (developer)
test("httpie-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"httpie-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: http-headers-reference/txt (developer)
test("http-headers-reference -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"http-headers-reference","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: git-commands/txt (developer)
test("git-commands -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"git-commands","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: ascii-table/txt (developer)
test("ascii-table -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"ascii-table","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: gitignore-generator/txt (developer)
test("gitignore-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"gitignore-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: git-branch-name/txt (developer)
test("git-branch-name -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"git-branch-name","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: semver-calculator/txt (developer)
test("semver-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"semver-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"1.2.3"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: semver-parser/txt (developer)
test("semver-parser -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"semver-parser","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"1.2.3"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: github-url-parser/txt (developer)
test("github-url-parser -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"github-url-parser","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"https://github.com/local-kit/kit"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sql-insert-generator/txt (developer)
test("sql-insert-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sql-insert-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sql-in-clause/txt (developer)
test("sql-in-clause -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sql-in-clause","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: mock-json/txt (developer)
test("mock-json -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"mock-json","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: html-formatter/txt (developer)
test("html-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"html-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: html-minifier/txt (developer)
test("html-minifier -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"html-minifier","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: css-formatter/txt (developer)
test("css-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"css-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: css-minifier/txt (developer)
test("css-minifier -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"css-minifier","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: subnet-calculator/txt (developer)
test("subnet-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"subnet-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"192.168.1.10/24"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: cidr-splitter/txt (developer)
test("cidr-splitter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"cidr-splitter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"10.0.0.0/16"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: ip-range-to-cidr/txt (developer)
test("ip-range-to-cidr -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"ip-range-to-cidr","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"192.168.0.1 - 192.168.0.20"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: ipv6-calculator/txt (developer)
test("ipv6-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"ipv6-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"2001:db8::1/64"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: ip-converter/txt (developer)
test("ip-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"ip-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"192.168.1.10"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: chmod-calculator/txt (developer)
test("chmod-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"chmod-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: unix-timestamp/txt (developer)
test("unix-timestamp -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"unix-timestamp","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: camel-case/txt (developer)
test("camel-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"camel-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: pascal-case/txt (developer)
test("pascal-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"pascal-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: snake-case/txt (developer)
test("snake-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"snake-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: kebab-case/txt (developer)
test("kebab-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"kebab-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: slug-generator/txt (developer)
test("slug-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"slug-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: whitespace-visualizer/txt (developer)
test("whitespace-visualizer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"whitespace-visualizer","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: constant-case/txt (developer)
test("constant-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"constant-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: dot-case/txt (developer)
test("dot-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"dot-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: path-case/txt (developer)
test("path-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"path-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: lowercase/txt (developer)
test("lowercase -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"lowercase","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: uppercase/txt (developer)
test("uppercase -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"uppercase","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: title-case/txt (developer)
test("title-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"title-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sentence-case/txt (developer)
test("sentence-case -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sentence-case","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: clamp-generator/txt (developer)
test("clamp-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"clamp-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: px-to-rem/txt (developer)
test("px-to-rem -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"px-to-rem","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: viewport-calculator/txt (developer)
test("viewport-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"viewport-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: grid-calculator/txt (developer)
test("grid-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"grid-calculator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: golden-ratio/txt (developer)
test("golden-ratio -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"golden-ratio","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: number-base-converter/txt (developer)
test("number-base-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"number-base-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: file-hash/txt (developer)
test("file-hash -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"file-hash","input":"file","accepts":["*/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: file-hash/json (developer)
test("file-hash -> json", async ({ page }, testInfo) => {
  const tool = {"id":"file-hash","input":"file","accepts":["*/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: totp-generator/txt (developer)
test("totp-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"totp-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: text-cleaner/txt (text)
test("text-cleaner -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"text-cleaner","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: word-counter/txt (text)
test("word-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"word-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: case-converter/txt (text)
test("case-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"case-converter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: text-analyzer/txt (text)
test("text-analyzer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"text-analyzer","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: character-counter/txt (text)
test("character-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"character-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: reading-time/txt (text)
test("reading-time -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"reading-time","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: remove-duplicate-lines/txt (text)
test("remove-duplicate-lines -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"remove-duplicate-lines","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sort-lines/txt (text)
test("sort-lines -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sort-lines","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: reverse-lines/txt (text)
test("reverse-lines -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"reverse-lines","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: remove-empty-lines/txt (text)
test("remove-empty-lines -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"remove-empty-lines","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-urls/txt (text)
test("extract-urls -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-urls","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-emails/txt (text)
test("extract-emails -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-emails","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-hashtags/txt (text)
test("extract-hashtags -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-hashtags","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-mentions/txt (text)
test("extract-mentions -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-mentions","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: lorem-ipsum/txt (text)
test("lorem-ipsum -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"lorem-ipsum","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: find-replace/txt (text)
test("find-replace -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"find-replace","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"Hello from local.kit","options":{"search":"local.kit","replace":"local"}});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: line-numbers/txt (text)
test("line-numbers -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"line-numbers","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: markdown-link-extractor/txt (text)
test("markdown-link-extractor -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"markdown-link-extractor","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: duplicate-word-finder/txt (text)
test("duplicate-word-finder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"duplicate-word-finder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: repeated-phrase-finder/txt (text)
test("repeated-phrase-finder -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"repeated-phrase-finder","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: shuffle-lines/txt (text)
test("shuffle-lines -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"shuffle-lines","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: trim-whitespace/txt (text)
test("trim-whitespace -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"trim-whitespace","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: remove-extra-spaces/txt (text)
test("remove-extra-spaces -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"remove-extra-spaces","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: strip-html-tags/txt (text)
test("strip-html-tags -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"strip-html-tags","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: smart-quotes/txt (text)
test("smart-quotes -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"smart-quotes","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-numbers/txt (text)
test("extract-numbers -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-numbers","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: extract-phone-numbers/txt (text)
test("extract-phone-numbers -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"extract-phone-numbers","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: sentence-counter/txt (text)
test("sentence-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"sentence-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: paragraph-counter/txt (text)
test("paragraph-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"paragraph-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: line-counter/txt (text)
test("line-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"line-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: fancy-text-generator/txt (text)
test("fancy-text-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"fancy-text-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: bold-text-generator/txt (text)
test("bold-text-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"bold-text-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: italic-text-generator/txt (text)
test("italic-text-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"italic-text-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: cursive-text-generator/txt (text)
test("cursive-text-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"cursive-text-generator","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: strikethrough-text/txt (text)
test("strikethrough-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"strikethrough-text","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: upside-down-text/txt (text)
test("upside-down-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"upside-down-text","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: small-caps-text/txt (text)
test("small-caps-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"small-caps-text","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: bubble-text/txt (text)
test("bubble-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"bubble-text","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: fancy-to-plain-text/txt (text)
test("fancy-to-plain-text -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"fancy-to-plain-text","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: text-redactor/txt (text)
test("text-redactor -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"text-redactor","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: svg-tools/svg (design)
test("svg-tools -> svg", async ({ page }, testInfo) => {
  const tool = {"id":"svg-tools","input":"file","accepts":["image/svg+xml",".svg",".woff",".woff2",".ttf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "svg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "svg" as TextFormat, bytes)).toBeNull();
});

// entry: palette-generator/txt (design)
test("palette-generator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"palette-generator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: font-pairing/txt (design)
test("font-pairing -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"font-pairing","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: font-inspector/txt (design)
test("font-inspector -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"font-inspector","input":"file","accepts":["image/svg+xml",".svg",".woff",".woff2",".ttf"],"multiple":false} as ToolInput;
  await runTool(page, tool, {"files":["sample-font.woff2"]});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: svg-optimizer/svg (design)
test("svg-optimizer -> svg", async ({ page }, testInfo) => {
  const tool = {"id":"svg-optimizer","input":"file","accepts":["image/svg+xml",".svg",".woff",".woff2",".ttf"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "svg");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "svg" as TextFormat, bytes)).toBeNull();
});

// entry: aspect-ratio/txt (design)
test("aspect-ratio -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"aspect-ratio","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: dpi-calculator/txt (design)
test("dpi-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"dpi-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: file-inspector/json (files)
test("file-inspector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"file-inspector","input":"file","accepts":["*/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: file-type-detector/json (files)
test("file-type-detector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"file-type-detector","input":"file","accepts":["*/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: file-size-analyzer/txt (files)
test("file-size-analyzer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"file-size-analyzer","input":"folder","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: file-size-analyzer/json (files)
test("file-size-analyzer -> json", async ({ page }, testInfo) => {
  const tool = {"id":"file-size-analyzer","input":"folder","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: duplicate-files/txt (files)
test("duplicate-files -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"duplicate-files","input":"folder","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: duplicate-files/json (files)
test("duplicate-files -> json", async ({ page }, testInfo) => {
  const tool = {"id":"duplicate-files","input":"folder","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: file-compare/txt (files)
test("file-compare -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"file-compare","input":"files","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: file-compare/json (files)
test("file-compare -> json", async ({ page }, testInfo) => {
  const tool = {"id":"file-compare","input":"files","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: folder-inspector/json (files)
test("folder-inspector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"folder-inspector","input":"folder","accepts":["*/*"],"multiple":true} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: time-calculator/txt (utilities)
test("time-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"time-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: date-difference/txt (utilities)
test("date-difference -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"date-difference","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: timezone-converter/txt (utilities)
test("timezone-converter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"timezone-converter","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: resolution-calculator/txt (utilities)
test("resolution-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"resolution-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: average-calculator/txt (utilities)
test("average-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"average-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: weighted-average/txt (utilities)
test("weighted-average -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"weighted-average","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"options":{"values":"10, 20, 30"}});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: world-clock/txt (utilities)
test("world-clock -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"world-clock","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: week-number/txt (utilities)
test("week-number -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"week-number","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: iso-8601-formatter/txt (utilities)
test("iso-8601-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"iso-8601-formatter","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"options":{"date":"2024-01-15"}});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: relative-time/txt (utilities)
test("relative-time -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"relative-time","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: countdown-timer/txt (utilities)
test("countdown-timer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"countdown-timer","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: duration-calculator/txt (utilities)
test("duration-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"duration-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: working-days/txt (utilities)
test("working-days -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"working-days","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: add-days/txt (utilities)
test("add-days -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"add-days","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: random-number/txt (utilities)
test("random-number -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"random-number","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: random-color/txt (utilities)
test("random-color -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"random-color","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: random-name/txt (utilities)
test("random-name -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"random-name","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: random-picker/txt (utilities)
test("random-picker -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"random-picker","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: dice-roller/txt (utilities)
test("dice-roller -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"dice-roller","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: bmi-calculator/txt (utilities)
test("bmi-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"bmi-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: calorie-calculator/txt (utilities)
test("calorie-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"calorie-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: age-calculator/txt (utilities)
test("age-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"age-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: pace-calculator/txt (utilities)
test("pace-calculator -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"pace-calculator","input":"none","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: social-character-counter/txt (social)
test("social-character-counter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"social-character-counter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: caption-formatter/txt (social)
test("caption-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"caption-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: line-break-formatter/txt (social)
test("line-break-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"line-break-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: hashtag-formatter/txt (social)
test("hashtag-formatter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"hashtag-formatter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: thread-splitter/txt (social)
test("thread-splitter -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"thread-splitter","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: exif-viewer/txt (security)
test("exif-viewer -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"exif-viewer","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: exif-remover/txt (security)
test("exif-remover -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"exif-remover","input":"file","accepts":["image/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: jwt-inspect/txt (security)
test("jwt-inspect -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"jwt-inspect","input":"text","accepts":null,"multiple":false} as ToolInput;
  await runTool(page, tool, {"text":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl"});
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: audio-inspector/txt (media)
test("audio-inspector -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"audio-inspector","input":"file","accepts":["audio/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: audio-inspector/json (media)
test("audio-inspector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"audio-inspector","input":"file","accepts":["audio/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});

// entry: video-inspector/txt (media)
test("video-inspector -> txt (no grammar: UTF-8 and NUL check only)", async ({ page }, testInfo) => {
  const tool = {"id":"video-inspector","input":"file","accepts":["video/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "txt" as TextFormat, bytes)).toBeNull();
});

// entry: video-inspector/json (media)
test("video-inspector -> json", async ({ page }, testInfo) => {
  const tool = {"id":"video-inspector","input":"file","accepts":["video/*"],"multiple":false} as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "json");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  const bytes = await downloadItem(page, item);
  expect(await textProblem(page, "json" as TextFormat, bytes)).toBeNull();
});
