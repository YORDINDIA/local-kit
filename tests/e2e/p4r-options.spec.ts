import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { zipSync, strToU8 } from "fflate";
import { pngFixture, pdfFixture, watchErrors, expectClean, type Fixture } from "./utils";

// Rows that need a browser (canvas and Web Audio impls) plus UI checks for password controls.

type Run = { error?: string; output: string; exports: number; exportText: string };

async function runTool(page: Page, slug: string, o: {
  files?: Fixture[]; text?: string; fills?: Record<string, string>; numbers?: Record<string, number>;
  selects?: Record<string, string>;
}): Promise<Run> {
  await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(600);
  if (o.files) await page.locator('[data-qa="tool-file-input"]').setInputFiles(o.files.map((f) => ({ name: f.name, mimeType: f.mimeType, buffer: f.buffer })));
  if (o.text !== undefined) await page.locator('[data-qa="tool-input"]').fill(o.text);
  for (const [k, v] of Object.entries(o.fills ?? {})) await page.locator("#option-" + k).fill(v);
  for (const [k, v] of Object.entries(o.numbers ?? {})) await page.locator("#option-" + k).fill(String(v));
  for (const [k, v] of Object.entries(o.selects ?? {})) await page.locator("#option-" + k).selectOption(v);
  await page.locator('[data-qa="tool-run"]').first().click();
  await page.waitForFunction(() => {
    const pane = document.querySelector('[data-qa="tool-output"]');
    return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
  }, null, { timeout: 90000 });
  const err = page.locator('[data-qa="tool-error"]');
  if (await err.count()) return { error: (await err.innerText()).trim(), output: "", exports: 0, exportText: "" };
  const actions = page.locator('[data-qa="tool-output-actions"]');
  const output = (await page.locator('[data-qa="tool-output"]').innerText()).trim();
  const exportText = [output, ...(await page.locator('[data-qa="tool-export"]').allInnerTexts()), ...(await page.locator('[data-qa="tool-metadata"]').allInnerTexts())].join(" | ");
  return { output, exports: await actions.count(), exportText };
}

function docxFixture(): Fixture {
  const xml = '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Browser DOCX line</w:t></w:r></w:p></w:body></w:document>';
  return { name: "letter.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(zipSync({ "word/document.xml": strToU8(xml) })) };
}

function pptxFixture(): Fixture {
  const xml = '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:t>Browser slide line</a:t></p:sld>';
  return { name: "deck.pptx", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", buffer: Buffer.from(zipSync({ "ppt/slides/slide1.xml": strToU8(xml) })) };
}

const WAV = new URL("./fixtures/sample.wav", import.meta.url);
const wavFixture = (name: string): Fixture => ({ name, mimeType: "audio/wav", buffer: readFileSync(WAV) });

async function fileName(page: Page): Promise<string> {
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.locator('[data-qa="tool-output-actions"] :is(button, a)', { hasText: "Download" }).first().click(),
  ]);
  return dl.suggestedFilename();
}

function ok(r: Run, label: string) {
  expect(r.error, label + " error: " + (r.error ?? "")).toBeUndefined();
  expect(r.exports, label + " produced no export").toBeGreaterThan(0);
}

test("image-transform: two PNG files give one ZIP", async ({ page }) => {
  const watch = watchErrors(page);
  const r = await runTool(page, "image-transform", { files: [pngFixture("a.png"), pngFixture("b.png")], numbers: { angle: 90 } });
  ok(r, "image-transform x2");
  expect(await fileName(page), "image-transform x2 should export a zip").toMatch(/\.zip$/);
  expectClean(watch, "image-transform x2");
});

test("image-transform: one PNG gives the selected format", async ({ page }) => {
  const r = await runTool(page, "image-transform", { files: [pngFixture("one.png")], selects: { format: "jpeg" }, numbers: { angle: 0 } });
  ok(r, "image-transform x1");
  expect(await fileName(page), "image-transform x1 should export jpeg").toMatch(/\.jpe?g$/);
});

test("image-effects: preset grayscale runs on one image", async ({ page }) => {
  ok(await runTool(page, "image-effects", { files: [pngFixture()] }), "image-effects");
});

test("image-watermark: text watermark runs", async ({ page }) => {
  ok(await runTool(page, "image-watermark", { files: [pngFixture()], fills: { text: "CONFIDENTIAL" } }), "image-watermark");
});

test("add-text-to-image: text runs", async ({ page }) => {
  ok(await runTool(page, "add-text-to-image", { files: [pngFixture()], fills: { text: "Hello photo" } }), "add-text-to-image");
});

test("add-caption: caption runs", async ({ page }) => {
  ok(await runTool(page, "add-caption", { files: [pngFixture()], fills: { caption: "A caption line" } }), "add-caption");
});

test("meme-generator: top and bottom text run", async ({ page }) => {
  ok(await runTool(page, "meme-generator", { files: [pngFixture()], fills: { topText: "TOP", bottomText: "BOTTOM" } }), "meme-generator");
});

test("image-redact: four region numbers run", async ({ page }) => {
  ok(await runTool(page, "image-redact", { files: [pngFixture()], numbers: { x: 0.1, y: 0.1, width: 0.5, height: 0.3 } }), "image-redact");
});

test("color-blindness-simulator: palette text with a type runs", async ({ page }) => {
  const r = await runTool(page, "color-blindness-simulator", { text: "#ff0000\n#00ff00", selects: { type: "protanopia" } });
  ok(r, "color-blindness-simulator");
  expect(r.exportText, "palette output reports the colour count").toMatch(/colors\W+2/);
});

test("audio-joiner: two WAV files join into one WAV", async ({ page }) => {
  const r = await runTool(page, "audio-joiner", { files: [wavFixture("a.wav"), wavFixture("b.wav")] });
  ok(r, "audio-joiner");
  expect(await fileName(page)).toMatch(/\.wav$/);
});

test("docx-to-pdf: uploaded DOCX converts", async ({ page }) => {
  const r = await runTool(page, "docx-to-pdf", { files: [docxFixture()] });
  ok(r, "docx-to-pdf");
  expect(await fileName(page)).toMatch(/\.pdf$/);
});

test("pptx-to-pdf: uploaded PPTX converts", async ({ page }) => {
  const r = await runTool(page, "pptx-to-pdf", { files: [pptxFixture()] });
  ok(r, "pptx-to-pdf");
  expect(await fileName(page)).toMatch(/\.pdf$/);
});

test("pdf-annotate: note text with x and y runs", async ({ page }) => {
  const pdf = await pdfFixture(1, "note.pdf");
  ok(await runTool(page, "pdf-annotate", { files: [pdf], fills: { text: "Reviewed" }, numbers: { x: 60, y: 120 } }), "pdf-annotate");
});

test("pdf-sign: signature text with x and y runs", async ({ page }) => {
  const pdf = await pdfFixture(1, "sign.pdf");
  ok(await runTool(page, "pdf-sign", { files: [pdf], fills: { name: "Jane Doe" }, numbers: { x: 60, y: 80 } }), "pdf-sign");
});

test("encrypt-file: password runs and is a password field", async ({ page }) => {
  await page.goto("/tools/encrypt-file/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  await expect(page.locator("#option-password")).toHaveAttribute("type", "password");
  await expect(page.getByText("Used for this run only. Never saved.")).toBeVisible();
  ok(await runTool(page, "encrypt-file", { files: [pngFixture()], fills: { password: "p4r-probe-pass-1" } }), "encrypt-file");
});

test("pdf-protect, pdf-change-password and pdf-restrict show password fields", async ({ page }) => {
  for (const slug of ["pdf-protect", "pdf-change-password", "pdf-restrict"]) {
    await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
    await expect.poll(() => page.locator('input[type="password"]').count(), { message: slug + " password fields" }).toBeGreaterThan(0);
  }
});

test("password values are not stored in browser storage", async ({ page }) => {
  const probe = "p4r-probe-storage-7731";
  await page.goto("/tools/pdf-protect/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  await page.locator("#option-password").fill(probe);
  await page.locator('[data-qa="tool-file-input"]').setInputFiles([{ name: "p.pdf", mimeType: "application/pdf", buffer: (await pdfFixture(1, "p.pdf")).buffer }]);
  await page.locator('[data-qa="tool-run"]').first().click();
  await page.waitForTimeout(3000);
  const dump = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
  expect(dump, "password found in web storage").not.toContain(probe);
});

// A 4x2 RGB PNG with a different colour in every cell, so a flip changes the bytes.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function asymmetricFixture(name: string): Fixture {
  const w = 4, h = 2;
  const colors = [
    [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]],
    [[0, 0, 0], [128, 128, 128], [255, 0, 255], [0, 255, 255]],
  ];
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b] = colors[y][x];
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr), pngChunk("IDAT", deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0)),
  ]);
  return { name, mimeType: "image/png", buffer: png };
}

async function downloadBytes(page: Page): Promise<Buffer> {
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.locator('[data-qa="tool-output-actions"] :is(button, a)', { hasText: "Download" }).first().click(),
  ]);
  return readFileSync(await dl.path());
}

test("image-effects: intensity and look change the output bytes", async ({ page }) => {
  const file = pngFixture("tone.png");
  await runTool(page, "image-effects", { files: [file], numbers: { intensity: 100 }, selects: { preset: "default" } });
  const full = await downloadBytes(page);
  await runTool(page, "image-effects", { files: [file], numbers: { intensity: 100 }, selects: { preset: "subtle" } });
  const subtle = await downloadBytes(page);
  await runTool(page, "image-effects", { files: [file], numbers: { intensity: 20 }, selects: { preset: "default" } });
  const low = await downloadBytes(page);
  expect(full.equals(subtle), "subtle look must differ from default").toBe(false);
  expect(full.equals(low), "intensity 20 must differ from 100").toBe(false);
});

test("image-rotate: flip select changes the output bytes", async ({ page }) => {
  const file = asymmetricFixture("arrow.png");
  await runTool(page, "image-rotate", { files: [file], selects: { flip: "none" } });
  const none = await downloadBytes(page);
  await runTool(page, "image-rotate", { files: [file], selects: { flip: "horizontal" } });
  const horizontal = await downloadBytes(page);
  await runTool(page, "image-rotate", { files: [file], selects: { flip: "vertical" } });
  const vertical = await downloadBytes(page);
  expect(horizontal.equals(none), "horizontal must differ from none").toBe(false);
  expect(vertical.equals(none), "vertical must differ from none").toBe(false);
  expect(horizontal.equals(vertical), "horizontal must differ from vertical").toBe(false);
});

test("docx-to-pdf and pptx-to-pdf show no wrap control", async ({ page }) => {
  for (const slug of ["docx-to-pdf", "pptx-to-pdf"]) {
    await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    await expect(page.locator("#option-wrap"), slug + " wrap control").toHaveCount(0);
  }
});

test("color-blindness-simulator: download is txt or json, never png", async ({ page }) => {
  await runTool(page, "color-blindness-simulator", { text: "#ff0000\n#00ff00", selects: { type: "deuteranopia" } });
  const name = await fileName(page);
  expect(name).toMatch(/\.(txt|json)$/);
});
