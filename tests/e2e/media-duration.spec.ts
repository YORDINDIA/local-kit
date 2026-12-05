import { test, expect, type Page } from "@playwright/test";
import { QA } from "./export-helpers";

const EBML_MAGIC = [0x1a, 0x45, 0xdf, 0xa3];

/** Record a short WebM with MediaRecorder in the page. Such files carry no duration header. */
async function recordWebm(page: Page): Promise<number[]> {
  return page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const g = canvas.getContext("2d")!;
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    recorder.start(200);
    let frame = 0;
    const paint = setInterval(() => {
      g.fillStyle = `hsl(${(frame++ * 10) % 360}, 80%, 50%)`;
      g.fillRect(0, 0, 320, 240);
    }, 33);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    clearInterval(paint);
    recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: "video/webm" });
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
}

/** Run a tool on the recorded WebM. Returns the error text (if any) and the first bytes of the output blob. */
async function runOnRecording(page: Page, toolId: string, bytes: number[]) {
  await page.goto(`/tools/${toolId}/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator(QA.run).first()).toBeVisible({ timeout: 15000 });
  const tab = page.locator(QA.tabFiles);
  if (await tab.count()) await tab.first().click();
  await page.locator(QA.fileInput).first().setInputFiles({ name: "screen-recording.webm", mimeType: "video/webm", buffer: Buffer.from(bytes) });
  await page.locator(QA.run).first().click();
  await expect(page.locator(`${QA.outputActions}, ${QA.error}`).first()).toBeVisible({ timeout: 90000 });
  const error = (await page.locator(QA.error).count()) ? (await page.locator(QA.error).first().innerText()).trim() : "";
  // The tool creates an object URL for each output preview. Read the last video blob it made.
  const output = await page.evaluate(async () => {
    const blobs = (window as unknown as { __videoBlobs: Blob[] }).__videoBlobs;
    const last = blobs[blobs.length - 1];
    if (!last) return null;
    return { type: last.type, size: last.size, head: Array.from(new Uint8Array(await last.slice(0, 4).arrayBuffer())) };
  });
  return { error, output };
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const blobs: Blob[] = [];
    (window as unknown as { __videoBlobs: Blob[] }).__videoBlobs = blobs;
    const original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (object: Blob | MediaSource) => {
      if (object instanceof Blob && object.type.startsWith("video/")) blobs.push(object);
      return original(object);
    };
  });
});

test("media duration: video-converter writes WebM from a MediaRecorder file", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const bytes = await recordWebm(page);
  const duration = await page.evaluate(async (data) => {
    const video = document.createElement("video");
    video.muted = true;
    video.src = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: "video/webm" }));
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("recording did not load"));
    });
    return String(video.duration);
  }, bytes);
  // Precondition: the recording has no duration header, so the seek workaround path runs.
  expect(duration).toBe("Infinity");

  const { error, output } = await runOnRecording(page, "video-converter", bytes);
  expect(error, "video-converter must not fail with a duration error").toBe("");
  expect(output, "an output video blob must exist").not.toBeNull();
  expect(output!.size).toBeGreaterThan(0);
  expect(output!.type, "output blob type").toMatch(/^video\/webm/);
  expect(output!.head).toEqual(EBML_MAGIC);
});

test("media duration: video-compress reads a MediaRecorder file", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const bytes = await recordWebm(page);
  const { error, output } = await runOnRecording(page, "video-compress", bytes);
  expect(error, "video-compress must not fail with a duration error").toBe("");
  expect(output, "an output video blob must exist").not.toBeNull();
  expect(output!.size).toBeGreaterThan(0);
  expect(output!.head).toEqual(EBML_MAGIC);
});
