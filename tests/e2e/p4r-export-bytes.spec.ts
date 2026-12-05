import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { QA, formatMismatch, runTool, sampleFor, type ToolInput } from "./export-helpers";

// Byte checks for the tools restored to real downloads.
// javascript-playground has no export: console output needs user code to run, which is not allowed in the worker.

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

test("remove-metadata -> png", async ({ page }, testInfo) => {
  const tool = { id: "remove-metadata", input: "file", accepts: ["image/*"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "png");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("png", await downloadItem(page, item))).toBeNull();
});

test("pdf-page-numbers -> pdf", async ({ page }, testInfo) => {
  const tool = { id: "pdf-page-numbers", input: "file", accepts: ["application/pdf"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "pdf");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  expect(formatMismatch("pdf", await downloadItem(page, item))).toBeNull();
});

test("svg-inspector -> txt", async ({ page }, testInfo) => {
  const tool = { id: "svg-inspector", input: "file", accepts: ["image/svg+xml", ".svg", ".woff", ".woff2", ".ttf"], multiple: false } as ToolInput;
  await runTool(page, tool, sampleFor(tool));
  const item = await openExportItem(page, "txt");
  testInfo.annotations.push({ type: "reached", description: "byte-check" });
  // No signature rule exists for txt. The check is that the report is UTF-8 text with the Valid line.
  expect((await downloadItem(page, item)).toString("utf8")).toContain("Valid: yes");
});
