import { expect, test, type Page } from "@playwright/test";

const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGM8kWLEgA0wYRUdtBIAFmEBbiBAe9oAAAAASUVORK5CYII=";

async function grantClipboard(context: import("@playwright/test").BrowserContext, baseURL: string | undefined) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseURL ?? "http://127.0.0.1:4173").origin });
}

test.describe("bottom navigation at 721 to 900 px", () => {
  for (const width of [721, 768, 900]) {
    test(`tabs work at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const tabs = page.locator(".bottom-tabs");
      await expect(tabs).toBeVisible();
      await tabs.getByRole("button", { name: "Favorites" }).click();
      await expect(page).toHaveURL(/favorites/);
      await tabs.getByRole("button", { name: "Recent" }).click();
      await expect(page).toHaveURL(/recent/);
      await tabs.getByRole("button", { name: "More" }).click();
      await expect(page.locator(".drawer")).toBeVisible();
      await page.locator(".drawer").getByRole("button", { name: "Home" }).click();
      await expect(page).not.toHaveURL(/recent|favorites/);
      await tabs.getByRole("button", { name: "Search" }).click();
      await expect(page.locator('[data-qa="palette"]')).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator('[data-qa="palette"]')).toHaveCount(0);
      await tabs.getByRole("button", { name: "Home" }).click();
      await expect(page).toHaveURL(/\/$/);
    });
  }
});

test("Local pill has an accessible name", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Local", exact: true })).toBeVisible();
});

test("command palette traps Tab and Shift+Tab, and Escape returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".search-pill").click();
  const dialog = page.locator('[data-qa="palette"]');
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-qa="palette"]'))), `Tab ${i + 1}`).toBe(true);
  }
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-qa="palette"]'))), `Shift+Tab ${i + 1}`).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.className ?? "")).toContain("search-pill");
});

test("command palette input and listbox have accessible names", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.keyboard.press("ControlOrMeta+K");
  const dialog = page.locator('[data-qa="palette"]');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox")).toHaveAccessibleName(/.+/);
  await expect(page.getByRole("listbox")).toHaveAccessibleName(/search results|.+/i);
});

test("Cmd+O opens the file chooser on a file tool", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tools/image-resize/");
  await expect(page.locator('[data-qa="tool-file-input"]').first()).toBeAttached();
  const chooser = page.waitForEvent("filechooser", { timeout: 4000 }).catch(() => null);
  await page.keyboard.press("ControlOrMeta+O");
  expect(await chooser, "Cmd+O must open a chooser").not.toBeNull();
});

test("Cmd+O does not open a chooser on a text-only tool", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tools/word-counter/");
  let opened = false;
  page.once("filechooser", () => { opened = true; });
  await page.keyboard.press("ControlOrMeta+O");
  await page.waitForTimeout(600);
  expect(opened).toBe(false);
});

test("denied clipboard on the drop card shows a message, not pasted text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('[data-qa="universal-drop"] button', { hasText: /paste/i }).click();
  await expect(page.locator('[data-qa="universal-drop"]')).not.toContainText("Text ready");
  await expect(page.locator(".drop-notice")).toContainText(/clipboard/i);
});

test("clipboard image is accepted as a file on the drop card", async ({ page, context, baseURL }) => {
  await grantClipboard(context, baseURL);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": new Blob([bytes], { type: "image/png" }) })]);
  }, PNG_B64);
  await page.locator('[data-qa="universal-drop"] button', { hasText: /paste/i }).click();
  await expect(page.locator('[data-qa="universal-drop"]')).toContainText("1 file ready");
});

test("denied clipboard on a tool page shows a message after Cmd+V", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tools/text-cleaner/");
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  await page.keyboard.press("ControlOrMeta+V");
  await expect(page.locator('[data-qa="shell-toast"]')).toContainText(/clipboard/i, { timeout: 4000 });
});

test("granted clipboard text reaches the tool input after Cmd+V", async ({ page, context, baseURL }) => {
  await grantClipboard(context, baseURL);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tools/text-cleaner/");
  await page.evaluate(() => navigator.clipboard.writeText("shell paste fixture"));
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  await page.keyboard.press("ControlOrMeta+V");
  await expect(page.locator('[data-qa="tool-input"]')).toHaveValue("shell paste fixture", { timeout: 10000 });
});

test("Cmd+S shows no shell toast", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tools/word-counter/");
  await page.keyboard.press("ControlOrMeta+S");
  await expect(page.locator('[data-qa="shell-toast"]')).toHaveCount(0);
});
