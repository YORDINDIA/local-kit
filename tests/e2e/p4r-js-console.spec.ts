import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Javascript-playground console Download txt.
// The console text is React state (html-playground.surface.tsx). The download must contain the logged text.

test("javascript-playground: Download txt writes the console text", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/tools/javascript-playground/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(400);
  await page.getByLabel("Code", { exact: true }).first().fill("console.log('round five console text');");
  const button = page.getByRole("button", { name: "Download txt" });
  await expect(button).toBeVisible({ timeout: 30000 });
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  const body = readFileSync((await download.path()) as string, "utf8");
  expect(body).toContain("round five console text");
});
