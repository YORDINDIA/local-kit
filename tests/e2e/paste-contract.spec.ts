import { expect, test, type BrowserContext } from "@playwright/test";

const PASTE_TEXT = "paste contract fixture 42";

async function grantClipboard(context: BrowserContext, baseURL: string | undefined) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseURL ?? "http://127.0.0.1:4173").origin });
}

test.describe("paste contract: lk:paste is the only paste event", () => {
  test("Cmd or Ctrl+V on home fills the drop card", async ({ page, context, baseURL }) => {
    await grantClipboard(context, baseURL);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate((text) => navigator.clipboard.writeText(text), PASTE_TEXT);
    await page.locator("body").click({ position: { x: 2, y: 2 } });
    await page.keyboard.press("ControlOrMeta+V");
    const card = page.locator('[data-qa="universal-drop"]');
    await expect(card).toContainText(/characters from your clipboard/, { timeout: 10000 });
    await expect(card).toContainText(String(PASTE_TEXT.length));
  });

  test("an lk:paste event on home fills the drop card", async ({ page, context, baseURL }) => {
    await grantClipboard(context, baseURL);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate((text) => navigator.clipboard.writeText(text), PASTE_TEXT);
    await page.evaluate(() => window.dispatchEvent(new Event("lk:paste")));
    await expect(page.locator('[data-qa="universal-drop"]')).toContainText(/characters from your clipboard/, { timeout: 10000 });
  });

  test("the drop card Paste button still fills the card", async ({ page, context, baseURL }) => {
    await grantClipboard(context, baseURL);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate((text) => navigator.clipboard.writeText(text), PASTE_TEXT);
    await page.locator('[data-qa="universal-drop"] button', { hasText: /paste/i }).click();
    await expect(page.locator('[data-qa="universal-drop"]')).toContainText(/characters from your clipboard/, { timeout: 10000 });
  });

  test("an lk:paste event on a tool page reaches the tool input", async ({ page, context, baseURL }) => {
    await grantClipboard(context, baseURL);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tools/text-cleaner/");
    await page.evaluate((text) => navigator.clipboard.writeText(text), PASTE_TEXT);
    await page.evaluate(() => window.dispatchEvent(new Event("lk:paste")));
    await expect(page.locator('[data-qa="tool-input"]')).toHaveValue(PASTE_TEXT, { timeout: 10000 });
  });
});
