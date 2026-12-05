import { expect, test, type Locator, type Page } from "@playwright/test";

// Encode support, checked against this browser. The browser counts as able to encode a format
// only when canvas.toBlob returns a blob whose type equals the requested MIME type. A browser that
// cannot encode returns image/png, so a type mismatch means unsupported.

interface EncodeAnswers {
  avif: boolean;
  webp: boolean;
}

// Answers the browser gives for the test page itself, not for the app.
async function browserEncodeAnswers(page: Page): Promise<EncodeAnswers> {
  return page.evaluate(async () => {
    const answer = async (type: string): Promise<boolean> => {
      const canvas = document.createElement("canvas");
      canvas.width = 2;
      canvas.height = 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.fillStyle = "#224466";
      ctx.fillRect(0, 0, 2, 2);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type));
      return blob?.type === type;
    };
    return { avif: await answer("image/avif"), webp: await answer("image/webp") };
  });
}

// Returns the select whose visible label text is exactly `label`.
function selectByLabel(page: Page, label: string): Locator {
  return page
    .locator(".option-field", { has: page.locator(".option-label", { hasText: new RegExp(`^${label}$`) }) })
    .locator("select");
}

async function optionValues(select: Locator): Promise<string[]> {
  return select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
}

test("image-compress lists AVIF and WebP exactly when the browser encodes them", async ({ page }) => {
  await page.goto("/tools/image-compress/", { waitUntil: "domcontentloaded" });
  const answers = await browserEncodeAnswers(page);
  const format = selectByLabel(page, "Format");
  await expect(format).toBeVisible();
  // The AVIF probe is async. Poll until the option list matches the browser's own answer.
  await expect.poll(async () => (await optionValues(format)).includes("avif")).toBe(answers.avif);
  await expect.poll(async () => (await optionValues(format)).includes("webp")).toBe(answers.webp);
});

test("photo-editor lists WebP exactly when the browser encodes it and never lists AVIF", async ({ page }) => {
  await page.goto("/tools/photo-editor/", { waitUntil: "domcontentloaded" });
  const answers = await browserEncodeAnswers(page);
  const format = selectByLabel(page, "Export format");
  await expect(format).toBeVisible();
  await expect.poll(async () => (await optionValues(format)).includes("webp")).toBe(answers.webp);
  expect(await optionValues(format)).not.toContain("avif");
});

test("Wi-Fi password input is a masked field with autofill and autocapitalize off", async ({ page }) => {
  await page.goto("/tools/qr-generator/", { waitUntil: "domcontentloaded" });
  await page.locator("button, [role=tab]").filter({ hasText: /Wi-Fi/ }).first().click();
  const password = page
    .locator(".option-field", { has: page.locator(".option-label", { hasText: /^Password$/ }) })
    .locator("input");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveAttribute("autocomplete", "off");
  await expect(password).toHaveAttribute("autocapitalize", "off");
});

test("records the blob type this browser returns for each encode request", async ({ page }) => {
  await page.goto("/tools/image-compress/", { waitUntil: "domcontentloaded" });
  const types = await page.evaluate(async () => {
    const out: Record<string, string> = {};
    for (const type of ["image/avif", "image/webp", "image/png", "image/jpeg"]) {
      const canvas = document.createElement("canvas");
      canvas.width = 2;
      canvas.height = 2;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#224466";
        ctx.fillRect(0, 0, 2, 2);
      }
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type));
      out[type] = blob ? blob.type : "null";
    }
    return out;
  });
  expect(types["image/png"]).toBe("image/png");
});
