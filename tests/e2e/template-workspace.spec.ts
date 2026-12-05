import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { QA, downloadFormat, runTool, sampleFor, type ToolInput } from "./export-helpers";

// Template workspace checks.
const THREE_PAGE_PDF = fileURLToPath(new URL("./fixtures/template-three-page.pdf", import.meta.url));

test.describe("template workspace", () => {
  test("paste event fills the text input of a text tool", async ({ page }) => {
    await page.goto("/tools/base64/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/plain", "Pasted from clipboard 123");
      document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
    });
    await expect(page.locator(QA.input).first()).toHaveValue("Pasted from clipboard 123");
  });

  test("Run is disabled for a text tool until text is entered", async ({ page }) => {
    await page.goto("/tools/base64/", { waitUntil: "domcontentloaded" });
    const run = page.locator(QA.run).first();
    await expect(run).toBeVisible({ timeout: 15000 });
    await expect(run).toHaveAttribute("aria-disabled", "true");
    await page.locator(QA.input).first().fill("hello");
    await expect(run).toHaveAttribute("aria-disabled", "false");
  });

  test("Run stays enabled for a tool with no input", async ({ page }) => {
    await page.goto("/tools/uuid-generator/", { waitUntil: "domcontentloaded" });
    const run = page.locator(QA.run).first();
    await expect(run).toBeVisible({ timeout: 15000 });
    await expect(run).toHaveAttribute("aria-disabled", "false");
  });
});

test.describe("template downloads", () => {
  test("image-to-ascii HTML export downloads a complete HTML document", async ({ page }) => {
    const tool: ToolInput = { id: "image-to-ascii", input: "file", accepts: ["image/*"], multiple: false };
    await runTool(page, tool, sampleFor(tool));
    const { bytes, filename } = await downloadFormat(page, "html");
    expect(filename).toMatch(/\.html?$/);
    const markup = bytes.toString("utf8").trimStart();
    expect(markup).toMatch(/^<!doctype html>/i);
    expect(markup).toMatch(/<meta charset="utf-8">/i);
    expect(markup).toMatch(/<title>[^<]+<\/title>/i);
    expect(markup).toMatch(/<body>\s*<pre[\s>][\s\S]*<\/pre>\s*<\/body>/i);
  });

  test("image-convert to JPEG downloads a .jpg file", async ({ page }) => {
    const tool: ToolInput = { id: "image-convert", input: "file", accepts: ["image/*"], multiple: false };
    const base = sampleFor(tool);
    await runTool(page, tool, { ...base, options: { ...base.options, format: "jpeg" } });
    await page.locator(QA.exportButton).first().click();
    const item = page.locator(`${QA.exportItems}[data-format="jpeg"]`).first();
    await expect(item).toBeVisible({ timeout: 10000 });
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
    const path = await download.path();
    if (!path) throw new Error("Download produced no file path");
    const bytes = readFileSync(path);
    expect(download.suggestedFilename()).toMatch(/\.jpg$/);
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
  });
});

test.describe("template PDF timing on a 3-page PDF", () => {
  test.setTimeout(300000);
  for (const id of ["pdf-to-images", "pdf-images"]) {
    test(`${id} timing`, async ({ page }) => {
      await page.goto(`/tools/${id}/`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
      const tab = page.locator(QA.tabFiles);
      if (await tab.count()) await tab.first().click();
      await page.locator(QA.fileInput).first().setInputFiles({ name: "three-page.pdf", mimeType: "application/pdf", buffer: readFileSync(THREE_PAGE_PDF) });
      const started = Date.now();
      await page.locator(QA.run).first().click();
      await expect(page.locator(`${QA.outputActions}, ${QA.error}`).first()).toBeVisible({ timeout: 240000 });
      const seconds = Math.round((Date.now() - started) / 100) / 10;
      const error = (await page.locator(QA.error).count()) ? (await page.locator(QA.error).first().innerText()).trim() : "";
      expect(error).toBe("");
    });
  }
});
