import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { QA, downloadFormat, loadFixture, runTool, sampleFor, type ToolInput } from "./export-helpers";
import { looksLikeHtml } from "../../src/features/pdf/helpers/html-sniff";

// Template follow-up checks.
const THREE_PAGE_PDF = fileURLToPath(new URL("./fixtures/template-three-page.pdf", import.meta.url));
const OPEN_PW = "OpenPw-7731-check";
const OWNER_PW = "OwnPw-4419-check";

async function openExportMenu(page: Page): Promise<string[]> {
  await page.locator(QA.exportButton).first().click();
  const items = page.locator(QA.exportItems);
  await expect(items.first()).toBeVisible({ timeout: 10000 });
  return items.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-format") ?? ""));
}

test.describe("batch export menus", () => {
  test.setTimeout(240000);

  test("batch-convert menu offers only ZIP", async ({ page }) => {
    const tool: ToolInput = { id: "batch-convert", input: "files", accepts: ["image/*"], multiple: true };
    await runTool(page, tool, sampleFor(tool));
    const formats = await openExportMenu(page);
    expect(formats).toEqual(["zip"]);
  });

  test("batch-rename menu offers only ZIP", async ({ page }) => {
    const tool: ToolInput = { id: "batch-rename", input: "file", accepts: ["*/*"] };
    await runTool(page, tool, sampleFor(tool));
    const formats = await openExportMenu(page);
    expect(formats).toEqual(["zip"]);
  });

  test("batch-resize with one image offers PNG and downloads a PNG", async ({ page }) => {
    const tool: ToolInput = { id: "batch-resize", input: "files", accepts: ["image/*"], multiple: true };
    await runTool(page, tool, { files: ["sample.png"], options: { width: 64 } });
    const formats = await openExportMenu(page);
    expect(formats).toContain("png");
    const item = page.locator(QA.exportItem("png")).first();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
    const path = await download.path();
    if (!path) throw new Error("Download produced no file path");
    const bytes = readFileSync(path);
    const signature = bytes.subarray(0, 4).toString("hex");
    expect(signature).toBe("89504e47");
  });

  test("batch-resize with two images offers ZIP with two PNG entries", async ({ page }) => {
    const tool: ToolInput = { id: "batch-resize", input: "files", accepts: ["image/*"], multiple: true };
    await runTool(page, tool, { files: ["sample.png", "sample.jpg"], options: { width: 64 } });
    const formats = await openExportMenu(page);
    expect(formats).toContain("zip");
    const item = page.locator(QA.exportItem("zip")).first();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
    const path = await download.path();
    if (!path) throw new Error("Download produced no file path");
    const entries = unzipSync(new Uint8Array(readFileSync(path)));
    const summary = Object.entries(entries).map(([name, data]) => ({ name, signature: Buffer.from(data.subarray(0, 4)).toString("hex") }));
    expect(summary.length).toBe(2);
    for (const entry of summary) expect(entry.signature.startsWith("89504e47") || entry.signature.startsWith("ffd8ff")).toBe(true);
  });
});

test.describe("pdf-images on a text-only PDF", () => {
  test.setTimeout(120000);
  const cases: Array<{ name: string; buffer: () => Buffer }> = [
    { name: "sample.pdf", buffer: () => loadFixture("sample.pdf").buffer },
    { name: "three-page.pdf", buffer: () => readFileSync(THREE_PAGE_PDF) },
  ];
  for (const fixture of cases) {
    test(`${fixture.name}: honest message and no export button`, async ({ page }) => {
      await page.goto("/tools/pdf-images/", { waitUntil: "domcontentloaded" });
      await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
      const tab = page.locator(QA.tabFiles);
      if (await tab.count()) await tab.first().click();
      await page.locator(QA.fileInput).first().setInputFiles({ name: fixture.name, mimeType: "application/pdf", buffer: fixture.buffer() });
      await page.locator(QA.run).first().click();
      const message = "No embedded raster images were found in this PDF.";
      await expect(page.locator(QA.output).first()).toContainText(message, { timeout: 60000 });
      const exportCount = await page.locator(QA.exportButton).count();
      expect(exportCount).toBe(0);
    });
  }
});

test.describe("pdf-protect password fields", () => {
  test.setTimeout(180000);

  test("passwords are masked and absent from storage, console, and output", async ({ page }) => {
    const consoleLines: string[] = [];
    page.on("console", (message) => consoleLines.push(message.text()));
    page.on("pageerror", (error) => consoleLines.push(String(error)));
    await page.goto("/tools/pdf-protect/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
    const tab = page.locator(QA.tabFiles);
    if (await tab.count()) await tab.first().click();
    await page.locator(QA.fileInput).first().setInputFiles(loadFixture("sample.pdf"));
    const open = page.locator("#option-password");
    const owner = page.locator("#option-ownerPassword");
    await open.fill(OPEN_PW);
    await owner.fill(OWNER_PW);
    const types = { open: await open.getAttribute("type"), owner: await owner.getAttribute("type") };
    const autocomplete = { open: await open.getAttribute("autocomplete"), owner: await owner.getAttribute("autocomplete") };
    await page.locator(QA.run).first().click();
    await expect(page.locator(`${QA.outputActions}, ${QA.error}`).first()).toBeVisible({ timeout: 120000 });
    const error = (await page.locator(QA.error).count()) ? (await page.locator(QA.error).first().innerText()).trim() : "";
    const dump = await page.evaluate(async () => {
      const out: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i) ?? ""; out["local:" + key] = localStorage.getItem(key) ?? ""; }
      for (let i = 0; i < sessionStorage.length; i++) { const key = sessionStorage.key(i) ?? ""; out["session:" + key] = sessionStorage.getItem(key) ?? ""; }
      const databases = indexedDB.databases ? await indexedDB.databases() : [];
      for (const info of databases) {
        if (!info.name) continue;
        const name = info.name;
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open(name);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        for (const store of Array.from(db.objectStoreNames)) {
          const rows = await new Promise<unknown[]>((resolve, reject) => {
            const request = db.transaction(store, "readonly").objectStore(store).getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          out["idb:" + name + "/" + store] = JSON.stringify(rows, (_key, value) => (value instanceof Blob ? "[Blob " + value.size + "]" : value));
        }
        db.close();
      }
      return out;
    });
    const stores = Object.keys(dump);
    const leakedIn = (secret: string) => [...stores.filter((key) => dump[key].includes(secret)), ...(consoleLines.some((line) => line.includes(secret)) ? ["console"] : [])];
    const leaks = { open: leakedIn(OPEN_PW), owner: leakedIn(OWNER_PW) };
    expect(types).toEqual({ open: "password", owner: "password" });
    expect(error).toBe("");
    expect(leaks.open).toEqual([]);
    expect(leaks.owner).toEqual([]);
  });
});

test.describe("paste and copy controls", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("Paste from clipboard fills a text tool", async ({ page }) => {
    await page.goto("/tools/base64/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
    await page.evaluate(() => navigator.clipboard.writeText("Clipboard text 4242"));
    await page.locator("button.link.btn.btn--sm").filter({ hasText: "Paste from clipboard" }).first().click();
    await expect(page.locator(QA.input).first()).toHaveValue("Clipboard text 4242", { timeout: 10000 });
  });

  test("output heading takes focus after a run", async ({ page }) => {
    const tool: ToolInput = { id: "uuid-generator", input: "none", accepts: null };
    await runTool(page, tool, sampleFor(tool));
    const focused = await page.evaluate(() => ({ tag: document.activeElement?.tagName ?? "", tabindex: document.activeElement?.getAttribute("tabindex") ?? "" }));
    expect(focused).toEqual({ tag: "STRONG", tabindex: "-1" });
  });

  test("copy failure shows the clipboard notice", async ({ page }) => {
    const tool: ToolInput = { id: "uuid-generator", input: "none", accepts: null };
    await runTool(page, tool, sampleFor(tool));
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("blocked")) } });
    });
    await page.getByRole("button", { name: "Copy", exact: true }).first().click();
    await expect(page.getByText("Copy failed. This browser blocked clipboard access", { exact: false })).toBeVisible({ timeout: 10000 });
  });

  test("file input accept value follows the tool accepts list", async ({ page }) => {
    const results: Record<string, string | null> = {};
    for (const id of ["pdf-protect", "image-convert", "batch-rename"]) {
      await page.goto(`/tools/${id}/`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
      results[id] = await page.locator(QA.fileInput).first().getAttribute("accept");
    }
    expect(results["pdf-protect"]).toBe("application/pdf");
    expect(results["image-convert"]).toBe("image/*");
    expect(results["batch-rename"]).toBeNull();
  });
});

test.describe("pdf-to-html export", () => {
  test.setTimeout(120000);

  test("HTML export is a document that opens as HTML", async ({ page }) => {
    const tool: ToolInput = { id: "pdf-to-html", input: "file", accepts: ["application/pdf"], multiple: false };
    await runTool(page, tool, sampleFor(tool));
    const { bytes, filename } = await downloadFormat(page, "html");
    expect(filename).toMatch(/\.html?$/);
    expect(looksLikeHtml(bytes)).toBe(true);
  });
});

test.describe("pdf-images with one embedded image", () => {
  test.setTimeout(120000);

  test("the single image downloads in its real format", async ({ page }) => {
    await page.goto("/tools/pdf-images/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
    const tab = page.locator(QA.tabFiles);
    if (await tab.count()) await tab.first().click();
    const embedded = readFileSync(fileURLToPath(new URL("./fixtures/template-embedded-image.pdf", import.meta.url)));
    await page.locator(QA.fileInput).first().setInputFiles({ name: "template-embedded-image.pdf", mimeType: "application/pdf", buffer: embedded });
    await page.locator(QA.run).first().click();
    await expect(page.locator(QA.exportButton).first()).toBeVisible({ timeout: 60000 });
    const formats = await openExportMenu(page);
    expect(formats).toEqual(["png"]);
    const item = page.locator(QA.exportItem("png")).first();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), item.click()]);
    const path = await download.path();
    if (!path) throw new Error("Download produced no file path");
    const bytes = readFileSync(path);
    expect(bytes.subarray(0, 4).toString("hex")).toBe("89504e47");
  });
});