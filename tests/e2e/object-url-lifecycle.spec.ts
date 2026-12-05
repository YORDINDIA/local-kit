import { expect, test } from "@playwright/test";
import { QA, runTool, type ToolInput } from "./export-helpers";

type LiveUrls = { __liveBlobUrls: Set<string> };

const REVERSE_AUDIO: ToolInput = { id: "reverse-audio", input: "file", accepts: ["audio/*"], multiple: false };

// Repeated runs on one page must not keep old preview object URLs alive.
// Each run creates a preview URL and a file URL. Only the current pair may stay live.
test("repeated runs keep only the current object URLs alive", async ({ page }) => {
  await page.addInitScript(() => {
    const live = new Set<string>();
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (object: Blob | MediaSource) => {
      const url = create(object);
      live.add(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      live.delete(url);
      revoke(url);
    };
    Object.defineProperty(window, "__liveBlobUrls", { value: live });
  });

  await runTool(page, REVERSE_AUDIO, { files: ["sample.wav"] });
  for (let run = 2; run <= 4; run += 1) {
    await page.locator(QA.run).first().click();
    await expect(page.locator(QA.outputActions).first()).toBeVisible({ timeout: 60000 });
  }

  await expect.poll(() => page.evaluate(() => (window as unknown as LiveUrls).__liveBlobUrls.size)).toBeLessThanOrEqual(2);
});
