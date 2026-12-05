import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// Quality check for the eight video tools.
// Input: a 3-second high-motion clip recorded in the page (full-frame noise, 30 fps, MediaRecorder).
// Per tool, two runs: quality low (expect 1,500,000 bps) and quality high (expect 12,000,000 bps).
// Assertions: the bitrate spy (wiring), then the high output at least 2x the low output. Medium is not checked.

const VIDEO_TOOLS = ["mute-video", "video-compress", "video-crop", "video-converter", "video-trim", "video-rotate", "video-speed", "video-resize"];

// Records every videoBitsPerSecond passed to MediaRecorder in this document. Re-runs on each navigation.
const RECORDER_SPY = () => {
  const Original = window.MediaRecorder;
  (window as unknown as { __bps: unknown[] }).__bps = [];
  if (!Original) return;
  window.MediaRecorder = class extends Original {
    constructor(stream: MediaStream, options?: MediaRecorderOptions) {
      (window as unknown as { __bps: unknown[] }).__bps.push(options?.videoBitsPerSecond);
      super(stream, options);
    }
  } as typeof MediaRecorder;
};

async function recordMotionClip(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 8000000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    const timer = setInterval(() => {
      const frame = ctx.createImageData(320, 240);
      for (let i = 0; i < frame.data.length; i += 4) {
        frame.data[i] = Math.random() * 255;
        frame.data[i + 1] = Math.random() * 255;
        frame.data[i + 2] = Math.random() * 255;
        frame.data[i + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
    }, 33);
    recorder.start(100);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    clearInterval(timer);
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(chunks, { type: "video/webm" }).arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  });
  return Buffer.from(base64, "base64");
}

async function runAt(page: Page, id: string, quality: "low" | "high", clip: Buffer): Promise<{ bps: unknown[]; size: number }> {
  await page.goto("/tools/" + id + "/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(400);
  await page.locator('[data-qa="tool-file-input"]').first().setInputFiles({ name: "motion.webm", mimeType: "video/webm", buffer: clip });
  await page.waitForTimeout(300);
  await page.locator("#option-quality").first().selectOption(quality);
  await page.locator('[data-qa="tool-run"]').first().click();
  const dl = page.locator('[data-qa="tool-output-actions"] :is(button, a)', { hasText: "Download" }).first();
  await expect(dl).toBeVisible({ timeout: 180000 });
  const bps = await page.evaluate(() => (window as unknown as { __bps: unknown[] }).__bps);
  const [d] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), dl.click()]);
  return { bps, size: readFileSync(await d.path()).length };
}

for (const id of VIDEO_TOOLS) {
  test(id + ": quality reaches the encoder and high output is at least 2x low", async ({ page }, testInfo) => {
    test.setTimeout(480000);
    await page.addInitScript(RECORDER_SPY);
    await page.goto("/tools/" + id + "/", { waitUntil: "domcontentloaded" });
    const clip = await recordMotionClip(page);
    const low = await runAt(page, id, "low", clip);
    const high = await runAt(page, id, "high", clip);
    testInfo.annotations.push({ type: "reached", description: "quality-check" });
    expect(low.bps, "low preset must reach MediaRecorder as 1.5 Mbps").toEqual([1500000]);
    expect(high.bps, "high preset must reach MediaRecorder as 12 Mbps").toEqual([12000000]);
    expect(high.size, "high " + high.size + " bytes must be >= 2 x low " + low.size + " bytes").toBeGreaterThanOrEqual(2 * low.size);
  });
}
