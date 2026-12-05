// Shared helpers for the export, no-network, and axe specs.
// Hook names come from the UI redesign plan. Each data-qa value must exist in src/ui.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";
import { looksLikeHtml } from "../../src/features/pdf/helpers/html-sniff";

export const FIXTURE_DIR = fileURLToPath(new URL("./fixtures/", import.meta.url));

/** Hosts that may load on page load only. A tool run must not contact them. */
export const ANALYTICS_HOSTS = ["static.cloudflareinsights.com", "cloudflareinsights.com"];

export const QA = {
  appShell: '[data-qa="app-shell"]',
  run: '[data-qa="tool-run"]',
  output: '[data-qa="tool-output"]',
  error: '[data-qa="tool-error"]',
  outputActions: '[data-qa="tool-output-actions"]',
  metadata: '[data-qa="tool-metadata"]',
  exportButton: '[data-qa="tool-export"]',
  exportItems: '[data-qa="tool-export-item"]',
  exportItem: (format: string) => `[data-qa="tool-export-item"][data-format="${format}"]`,
  input: '[data-qa="tool-input"]',
  fileInput: '[data-qa="tool-file-input"]',
  tabFiles: '[data-qa="tool-tab-files"]',
  tabText: '[data-qa="tool-tab-text"]',
  status: '[data-qa="tool-status"]',
};

const MIME: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", bmp: "image/bmp",
  gif: "image/gif", svg: "image/svg+xml", pdf: "application/pdf", wav: "audio/wav",
  webm: "video/webm", mp4: "video/mp4", zip: "application/zip", txt: "text/plain",
};

export interface Fixture { name: string; mimeType: string; buffer: Buffer }

export function loadFixture(name: string): Fixture {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  return { name, mimeType: MIME[ext] ?? "application/octet-stream", buffer: readFileSync(join(FIXTURE_DIR, name)) };
}

export interface ToolInput {
  id: string;
  input: string;
  accepts: string | string[] | null;
  multiple?: boolean;
}

export interface Sample {
  text?: string;
  files?: string[];
  options?: Record<string, string | number | boolean>;
}

export const TEXT_SAMPLE = "Hello from local.kit.\nSecond line for testing.\nThird line 123.\n";

/** Text inputs that need a specific shape. */
const TEXT_BY_ID: Record<string, string> = {
  "html-to-pdf": "<!doctype html><html><body><h1>Sample</h1><p>Hello from local.kit.</p></body></html>",
  "markdown-to-pdf": "# Sample\n\nHello from **local.kit**.\n",
  "text-favicon": "LK",
  "mime-lookup": "image/png",
};

/** Tools whose sample files cannot come from the accepts rule. */
const FILES_BY_ID: Record<string, string[]> = {
  "jpg-to-png": ["sample.jpg"],
  "jpg-to-webp": ["sample.jpg"],
  "png-to-jpg": ["sample.png"],
  "png-to-webp": ["sample.png"],
  "webp-to-jpg": ["sample.webp"],
  "webp-to-png": ["sample.webp"],
  "bmp-to-png": ["sample.bmp"],
  "gif-to-png": ["sample.gif"],
  "gif-frames": ["sample.gif"],
  "svg-to-png": ["sample.svg"],
  "video-to-gif": ["sample.webm"],
  "batch-rename": ["sample.png"],
  "file-compare": ["sample.png", "sample.txt"],
  "file-size-analyzer": ["sample.png", "sample.jpg", "sample.txt"],
  "duplicate-files": ["sample.png", "sample.png", "sample.txt"],
  "batch-images": ["sample.png", "sample.jpg"],
  "signature-extractor": ["signature-ink.png"],
  "encrypt-file": ["sample.txt"],
  "audio-joiner": ["sample.wav"],
  "decrypt-file": ["sample.txt"],
};

/** Per-tool option values. Filled by the baseline probe where a default run fails. */
const OPTIONS_BY_ID: Record<string, Record<string, string | number | boolean>> = {
  "image-resize": { width: 64 },
  "batch-resize": { width: 64 },
  "pdf-delete-pages": { mode: "ranges", ranges: "1" },
  "pdf-delete-blank": { mode: "ranges", ranges: "1" },
};

function fileFor(accepts: string): string {
  if (/pdf/.test(accepts)) return "sample.pdf";
  if (/audio/.test(accepts)) return "sample.wav";
  if (/video/.test(accepts)) return "sample.webm";
  if (/gif/.test(accepts)) return "sample.gif";
  if (/svg/.test(accepts)) return "sample.svg";
  if (/zip/.test(accepts)) return "sample.zip";
  return "sample.png";
}

/** Build the sample input for a tool. The rule: pick a fixture that matches the tool's accepts value. */
export function sampleFor(tool: ToolInput): Sample {
  const options = OPTIONS_BY_ID[tool.id];
  if (tool.input === "none") return { options };
  if (tool.input === "text") return { text: TEXT_BY_ID[tool.id] ?? TEXT_SAMPLE, options };
  if (FILES_BY_ID[tool.id]) return { files: FILES_BY_ID[tool.id], options };
  if (tool.input === "folder") return { files: ["sample.png", "sample.jpg", "sample.txt"], options };
  const accepts = [tool.accepts ?? ""].flat().join(" ");
  const one = fileFor(accepts);
  return { files: tool.multiple ? [one, one] : [one], options };
}

/** Returns null when the bytes match the format. Otherwise returns the first failing check. */
export function formatMismatch(format: string, bytes: Buffer): string | null {
  const head = (n: number) => [...bytes.subarray(0, n)].map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  const at = (offset: number, text: string) => bytes.subarray(offset, offset + text.length).toString("latin1") === text;
  const fail = (expected: string) => `expected ${expected}, got bytes [${head(12) || "empty"}] (${JSON.stringify(bytes.subarray(0, 24).toString("latin1"))})`;
  switch (format) {
    case "png":
      return bytes[0] === 0x89 && at(1, "PNG") ? null : fail("PNG signature 89 50 4E 47");
    case "jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? null : fail("JPEG signature FF D8 FF");
    case "gif":
      return at(0, "GIF87a") || at(0, "GIF89a") ? null : fail("GIF87a or GIF89a");
    case "webp":
      return at(0, "RIFF") && at(8, "WEBP") ? null : fail("RIFF at 0 and WEBP at 8");
    case "pdf":
      return at(0, "%PDF-") ? null : fail("%PDF-");
    case "wav":
      return at(0, "RIFF") && at(8, "WAVE") ? null : fail("RIFF at 0 and WAVE at 8");
    case "webm":
      return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3 ? null : fail("EBML 1A 45 DF A3");
    case "mp4":
      return at(4, "ftyp") ? null : fail("ftyp at bytes 4 to 7");
    case "ico":
      return bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0 ? null : fail("ICO header 00 00 01 00");
    case "zip":
      return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04 ? null : fail("ZIP signature 50 4B 03 04");
    case "html":
      return looksLikeHtml(bytes) ? null : fail("HTML document marker <!doctype html or <html in the first 512 bytes");
    case "lk-encrypted":
      return at(0, "YORD-ENC-v1\n") ? null : fail("YORD-ENC-v1 header");
    default:
      return `no signature rule for ${format}`;
  }
}

export function isAllowedAnalytics(url: string): boolean {
  const host = new URL(url).hostname;
  return ANALYTICS_HOSTS.some((name) => host === name || host.endsWith(`.${name}`));
}

async function setOption(page: Page, key: string, value: string | number | boolean): Promise<void> {
  const control = page.locator(`#option-${key}`).first();
  if (!(await control.count())) return;
  const tag = await control.evaluate((node) => node.tagName.toLowerCase());
  if (tag === "select") await control.selectOption(String(value));
  else if (typeof value === "boolean") { if ((await control.isChecked()) !== value) await control.click(); }
  else await control.fill(String(value));
}

/** Open a tool, supply the sample, run it, and wait for the output or error state. */
export async function runTool(page: Page, tool: ToolInput, sample: Sample): Promise<void> {
  await page.goto(`/tools/${tool.id}/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
  if (sample.files) {
    const tab = page.locator(QA.tabFiles);
    if (await tab.count()) await tab.first().click();
    await page.locator(QA.fileInput).first().setInputFiles(sample.files.map(loadFixture));
  } else if (sample.text !== undefined) {
    const tab = page.locator(QA.tabText);
    if (await tab.count()) await tab.first().click();
    await page.locator(QA.input).first().fill(sample.text);
  }
  for (const [key, value] of Object.entries(sample.options ?? {})) await setOption(page, key, value);
  await page.locator(QA.run).first().click();
  await expect(page.locator(`${QA.outputActions}, ${QA.error}`).first()).toBeVisible({ timeout: 60000 });
  if (await page.locator(QA.error).count()) {
    const message = (await page.locator(QA.error).first().innerText()).trim();
    throw new Error(`Setup failed: tool run returned an error: ${message}`);
  }
}

/** Open the export menu, pick one format, and return the downloaded bytes. */
export async function downloadFormat(page: Page, format: string): Promise<{ bytes: Buffer; filename: string }> {
  await page.locator(QA.exportButton).first().click();
  const item = page.locator(QA.exportItem(format)).first();
  await expect(item, `export menu item data-format=${format}`).toBeVisible({ timeout: 10000 });
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
  const path = await download.path();
  if (!path) throw new Error("Download produced no file path");
  return { bytes: readFileSync(path), filename: download.suggestedFilename() };
}
