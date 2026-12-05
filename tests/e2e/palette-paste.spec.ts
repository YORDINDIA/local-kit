import { expect, test } from "@playwright/test";

// An empty palette opens the first tool on Enter. Typing "paste" shows the Paste row,
// and Enter dispatches lk:paste, the only paste event.
type PasteWindow = Window & { __pasteEvents?: number };

test.describe("command palette paste", () => {
  test("Enter on an empty palette opens the first tool, not Paste", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.keyboard.press("ControlOrMeta+K");
    await expect(page.locator('[data-qa="palette"]')).toBeVisible();
    await expect(page.locator('[data-qa="palette-paste"]')).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/tools\//, { timeout: 10000 });
  });

  test('typing "paste" shows the Paste row, and Enter dispatches lk:paste', async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseURL ?? "http://127.0.0.1:4173").origin });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate(() => {
      const w = window as PasteWindow;
      w.__pasteEvents = 0;
      window.addEventListener("lk:paste", () => { w.__pasteEvents = (w.__pasteEvents ?? 0) + 1; });
    });
    await page.keyboard.press("ControlOrMeta+K");
    await page.locator('[data-qa="palette"] input').fill("paste");
    await expect(page.locator('[data-qa="palette-paste"]')).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-qa="palette"]')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => (window as PasteWindow).__pasteEvents ?? 0)).toBe(1);
  });
});
