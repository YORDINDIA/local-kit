import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// Audio-fade fadeOut. A 5 s WAV is built inside the test (8 kHz, 16-bit mono sine).
// fadeIn is 0. fadeOut 1 and fadeOut 3 must produce different bytes.

function wav5s(): Buffer {
  const rate = 8000;
  const seconds = 5;
  const samples = rate * seconds;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 16000), i * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

async function outputFor(page: Page, fadeOut: string): Promise<Buffer> {
  await page.goto("/tools/audio-fade/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(400);
  await page.locator('[data-qa="tool-file-input"]').first().setInputFiles({ name: "tone5.wav", mimeType: "audio/wav", buffer: wav5s() });
  await page.waitForTimeout(300);
  await page.locator("#option-fadeIn").fill("0");
  await page.locator("#option-fadeOut").fill(fadeOut);
  await page.locator('[data-qa="tool-run"]').first().click();
  const dl = page.locator('[data-qa="tool-output-actions"] :is(button, a)', { hasText: "Download" }).first();
  await expect(dl).toBeVisible({ timeout: 60000 });
  const [d] = await Promise.all([page.waitForEvent("download"), dl.click()]);
  return readFileSync(await d.path());
}

test("audio-fade: fadeOut 1 and fadeOut 3 change the output bytes (fadeIn 0, 5 s input)", async ({ page }) => {
  test.setTimeout(180000);
  const one = await outputFor(page, "1");
  const three = await outputFor(page, "3");
  const h = (b: Buffer) => createHash("sha1").update(b).digest("hex");
  expect(h(one), "fadeOut 1 and fadeOut 3 must produce different bytes").not.toBe(h(three));
});
