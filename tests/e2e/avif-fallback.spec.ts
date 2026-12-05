import { expect, test } from "@playwright/test";

// with canEncode("avif") forced to false, AVIF is not offered. canEncode accepts a blob only when
// its MIME type equals the requested type, so the init script returns PNG for every AVIF request.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      return originalToBlob.call(this, callback, type === "image/avif" ? "image/png" : type, quality);
    };
    if (typeof OffscreenCanvas !== "undefined") {
      const originalConvert = OffscreenCanvas.prototype.convertToBlob;
      OffscreenCanvas.prototype.convertToBlob = function (options) {
        return originalConvert.call(this, options?.type === "image/avif" ? { ...options, type: "image/png" } : options);
      };
    }
  });
});

test("image-compress does not offer AVIF when canEncode(avif) is false", async ({ page }) => {
  await page.goto("/tools/image-compress/", { waitUntil: "domcontentloaded" });
  const format = page.locator(".option-field", { has: page.locator(".option-label", { hasText: /^Format$/ }) }).locator("select");
  await expect(format).toBeVisible();
  await expect.poll(async () => format.locator("option").evaluateAll((opts) => opts.map((o) => (o as HTMLOptionElement).value))).not.toContain("avif");
});

// Open item: the notice shows only when the saved or preset format is avif. The UI cannot select avif when
// canEncode(avif) is false, and no persisted option route exists. Enable this once a seed route exists.
test.skip("avif-fallback-notice is visible when a saved AVIF choice falls back", async ({ page }) => {
  await page.goto("/tools/image-compress/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="avif-fallback-notice"]')).toBeVisible();
});
