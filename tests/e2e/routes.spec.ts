import { expect, test } from "@playwright/test";
import { canonicalSlugs, expectClean, gotoClean } from "./utils";

const slugs = canonicalSlugs();

test("catalog has exactly 546 canonical tool routes", () => {
  expect(slugs.length, `dist/tools contains ${slugs.length} route directories`).toBe(546);
  expect(new Set(slugs).size).toBe(546);
});

for (const slug of slugs) {
  test(`tool route /tools/${slug}/ renders`, async ({ page }) => {
    const watch = await gotoClean(page, `/tools/${slug}/`, slug);
    const heading = (await page.locator("h1").first().innerText()).trim();
    expect(heading.length, `${slug} has empty H1`).toBeGreaterThan(0);
    expect(heading, `${slug} H1`).not.toBe("Tool not found");
    await page.waitForTimeout(450);
    const run = page.locator("button:visible").filter({ hasText: /Run|Preview|Generate|Redact|Apply|Capture|Take photo|Start|Encode|Convert|Analyse|Analyze|Calculate|Compress|Flatten|Organize|Compare|Scan|Create ZIP|Extract|Browse|Render/i }).first();
    await expect(run, `${slug} run control`).toBeVisible();
    await page.waitForTimeout(30);
    expectClean(watch, slug);
  });
}
