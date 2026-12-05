import { expect, test } from "@playwright/test";
import { downloadFormat, runTool, type ToolInput } from "./export-helpers";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04];

const VIDEO_FRAMES: ToolInput = { id: "video-frames", input: "file", accepts: ["video/*"], multiple: false } as ToolInput;

// The sample clip lasts 1.508 seconds. The default run (start 0, interval 1 second) yields frames at 0.00 s and 1.00 s.
// The UI exposes only the start option for video-frames, so the one-frame run starts at 1.2 s.

// Default options: a multi-frame run. The PNG export yields the first frame, and the ZIP export yields all frames.
test("video-frames default PNG export is one valid PNG", async ({ page }) => {
  await runTool(page, VIDEO_FRAMES, { files: ["sample.webm"] });
  const { bytes, filename } = await downloadFormat(page, "png");

  expect(filename).toMatch(/\.png$/u);
  expect(bytes.length).toBeGreaterThan(8);
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);

  const decoded = await page.evaluate(async (base64: string) => {
    const binary = atob(base64);
    const data = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([data], { type: "image/png" }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, bytes.toString("base64"));
  expect(decoded.width).toBeGreaterThan(0);
  expect(decoded.height).toBeGreaterThan(0);
});

test("video-frames multi-frame run downloads a ZIP and the first frame as a PNG", async ({ page }) => {
  await runTool(page, VIDEO_FRAMES, { files: ["sample.webm"] });

  const zip = await downloadFormat(page, "zip");
  expect(zip.filename).toMatch(/\.zip$/u);
  expect([...zip.bytes.subarray(0, 4)]).toEqual(ZIP_SIGNATURE);
  expect(zip.bytes.includes(Buffer.from("frame-001-0.00s.png"))).toBe(true);
  expect(zip.bytes.includes(Buffer.from("frame-002-1.00s.png"))).toBe(true);

  const png = await downloadFormat(page, "png");
  expect(png.filename).toMatch(/^frame-001-0\.00s\.png$/u);
  expect([...png.bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
});

test("video-frames one-frame run yields one PNG", async ({ page }) => {
  await runTool(page, VIDEO_FRAMES, { files: ["sample.webm"], options: { start: 1.2 } });
  const { bytes, filename } = await downloadFormat(page, "png");

  expect(filename).toMatch(/^frame-001-1\.20s\.png$/u);
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
});
