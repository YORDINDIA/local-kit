// Captures UI evidence with the locally installed Chrome.
// Run: node src/ui/screenshots.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "screenshots");
mkdirSync(out, { recursive: true });
const base = process.argv[2] ?? "http://127.0.0.1:5180";

const widths = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 768 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
];
const views = [
  { name: "home", path: "/" },
  { name: "category", path: "/images/" },
  { name: "tool", path: "/tools/json-studio/" },
];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const issues = [];
for (const view of views) {
  for (const size of widths) {
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", (error) => issues.push(`${view.name}@${size.name}: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") issues.push(`${view.name}@${size.name}: console: ${message.text()}`);
    });
    try {
      await page.goto(`${base}${view.path}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(700);
      await page.screenshot({ path: resolve(out, `${view.name}-${size.name}.png`), fullPage: false });
    } catch (error) {
      issues.push(`${view.name}@${size.name}: ${String(error).split("\n")[0]}`);
    }
    await context.close();
  }
}
await browser.close();
console.log(JSON.stringify({ saved: `${views.length * widths.length} screenshots`, issues }, null, 2));
