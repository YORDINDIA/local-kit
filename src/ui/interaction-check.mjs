import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:5180";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
const results = {};
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);

await page.keyboard.press("Control+k");
results.paletteOpened = await page.getByRole("dialog", { name: /search/i }).first().isVisible().catch(() => false);
await page.keyboard.type("json studio");
await page.waitForTimeout(250);
results.paletteResults = await page.locator(".palette__item").count();
await page.keyboard.press("Enter");
await page.waitForTimeout(400);
results.navigatedToTool = page.url();

await page.locator(".tool-textarea").fill('{"a":1,"b":[2,3]}');
await page.getByRole("button", { name: /^Run$/ }).first().click();
await page.waitForTimeout(700);
results.statusText = await page.locator(".tool-status").innerText().catch(() => "missing");
results.outputText = await page.locator(".preview--text").innerText().catch(() => "missing");

await page.locator(".topbar__actions button[aria-label='Toggle theme']").click();
await page.waitForTimeout(150);
results.theme = await page.locator("html").getAttribute("data-theme");
await page.screenshot({ path: "src/ui/screenshots/tool-dark-1440.png" });

await page.goto(`${base}/favorites/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(250);
results.favoritesHeading = await page.locator("h1").innerText();

await page.goto(`${base}/settings/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(250);
results.settingsControls = await page.locator(".setting-row").count();
await page.getByRole("switch", { name: "Remember files" }).click();
await page.waitForTimeout(100);

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on("pageerror", (error) => errors.push(`mobile: ${error.message}`));
await mobile.goto(base, { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(300);
await mobile.getByRole("button", { name: "Open navigation" }).click();
results.drawerOpened = await mobile.locator(".drawer").isVisible();
await mobile.locator(".drawer").getByRole("button", { name: /Images/ }).click();
await mobile.waitForTimeout(300);
results.mobileNavigation = mobile.url();
await mobile.screenshot({ path: "src/ui/screenshots/category-mobile-drawer-390.png" });

await browser.close();
console.log(JSON.stringify({ results, errors }, null, 2));
