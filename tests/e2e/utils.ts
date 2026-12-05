import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { PDFDocument } from "@cantoo/pdf-lib";
import { zipSync, strToU8 } from "fflate";

const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGM8kWLEgA0wYRUdtBIAFmEBbiBAe9oAAAAASUVORK5CYII=";
const JPEG_B64 = ("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCOiiivmj7A/9k=").replace(/\s+/g, "");

export interface Fixture {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export function pngFixture(name = "sample.png"): Fixture {
  return { name, mimeType: "image/png", buffer: Buffer.from(PNG_B64, "base64") };
}

export function jpegFixture(name = "sample.jpg"): Fixture {
  return { name, mimeType: "image/jpeg", buffer: Buffer.from(JPEG_B64, "base64") };
}

export function textFixture(name: string, text: string): Fixture {
  return { name, mimeType: "text/plain", buffer: Buffer.from(text, "utf8") };
}

export async function pdfFixture(pages = 2, name = "sample.pdf"): Promise<Fixture> {
  const doc = await PDFDocument.create();
  for (let index = 0; index < pages; index += 1) {
    const page = doc.addPage([300, 200]);
    page.drawText(`Page ${index + 1}`, { x: 24, y: 160, size: 18 });
  }
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

export function zipFixture(name = "sample.zip"): Fixture {
  const entries: Record<string, Uint8Array> = {
    "hello.txt": strToU8("hello from zip\n"),
    "docs/note.txt": strToU8("second file\n"),
  };
  return { name, mimeType: "application/zip", buffer: Buffer.from(zipSync(entries)) };
}

export function asFilePayload(fixture: Fixture) {
  return { name: fixture.name, mimeType: fixture.mimeType, buffer: fixture.buffer };
}

export function canonicalSlugs(): string[] {
  const root = join(process.cwd(), "dist", "tools");
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsHtml(join(root, entry.name, "index.html")))
    .map((entry) => entry.name)
    .sort();
}

function existsHtml(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export interface ErrorWatch {
  errors: string[];
  stop: () => void;
}

export function watchErrors(page: Page): ErrorWatch {
  const errors: string[] = [];
  const onPageError = (error: Error) => errors.push(`pageerror: ${error.message}`);
  const onConsole = (message: { type: () => string; text: () => string }) => {
    if (message.type() === "error") errors.push(`console.error: ${message.text()}`);
  };
  page.on("pageerror", onPageError);
  page.on("console", onConsole);
  return {
    errors,
    stop: () => {
      page.off("pageerror", onPageError);
      page.off("console", onConsole);
    },
  };
}

export function expectClean(watch: ErrorWatch, label: string) {
  expect(watch.errors, `${label}: ${watch.errors.join(" | ")}`).toEqual([]);
}

export async function gotoClean(page: Page, path: string, label = path) {
  const watch = watchErrors(page);
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first(), `${label} H1`).toBeVisible({ timeout: 15000 });
  expect(response?.status(), `${label} status`).toBe(200);
  return watch;
}

/** Run a tool through the real browser UI and return the output pane text. */
export async function runToolUI(
  page: Page,
  slug: string,
  options: {
    text?: string;
    files?: Fixture[];
    selects?: Record<string, string>;
    numbers?: Record<string, number>;
    switches?: string[];
    expectFiles?: boolean;
  } = {},
): Promise<{ output: string; metadata: string; files: number; error?: string }> {
  await page.goto(`/tools/${slug}/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  // The bridge swaps the registry after async init; the workspace resets its
  // state when the spec identity changes. Wait for that before entering input.
  await page.waitForTimeout(600);
  const runButton = page.locator('[data-qa="tool-run"]').first();
  await expect(runButton, `${slug} Run button`).toBeVisible();

  if (options.files?.length) {
    const fileTab = page.locator('[data-qa="tool-tab-files"]');
    if (await fileTab.count()) await fileTab.click();
    const chooser = page.locator('[data-qa="tool-file-input"]').first();
    await expect(chooser, `${slug} file input`).toHaveCount(1);
    await chooser.setInputFiles(options.files.map(asFilePayload));
  } else if (options.text !== undefined) {
    const area = page.locator('[data-qa="tool-input"]').first();
    if (await area.count()) await area.fill(options.text);
  }

  for (const [key, value] of Object.entries(options.selects ?? {})) {
    const control = page.locator(`#option-${key}`);
    if (await control.count()) await control.selectOption(value);
  }
  for (const [key, value] of Object.entries(options.numbers ?? {})) {
    const control = page.locator(`#option-${key}`);
    if (await control.count()) await control.fill(String(value));
  }
  for (const key of options.switches ?? []) {
    const control = page.locator(`#option-${key}`);
    if (await control.count()) await control.click();
  }

  await runButton.click();
  await expect(page.locator('[data-qa="tool-status"]')).toHaveAttribute("class", /tool-status/, { timeout: 2000 }).catch(() => undefined);
  await page.waitForFunction(() => {
    const pane = document.querySelector('[data-qa="tool-output"]');
    return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
  }, null, { timeout: 30000 });
  const errorNode = page.locator('[data-qa="tool-error"]');
  if (await errorNode.count()) {
    return { output: "", metadata: "", files: 0, error: (await errorNode.innerText()).trim() };
  }
  const output = (await page.locator('[data-qa="tool-output"]').innerText()).trim();
  const metadata = await page.locator('[data-qa="tool-metadata"]').count() ? (await page.locator('[data-qa="tool-metadata"]').innerText()).trim() : "";
  const files = await page.locator('[data-qa="tool-export-item"]').count();
  return { output, metadata, files };
}

export function isSameOriginRequest(url: string, origin: string): boolean {
  if (/^(blob|data|about|chrome-extension):/i.test(url)) return true;
  try {
    return new URL(url, origin).origin === new URL(origin).origin;
  } catch {
    return false;
  }
}
