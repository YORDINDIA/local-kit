import { expect, test, type Locator, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOL_BY_ID } from "../../src/core/registry";
import { pdfFixture, pngFixture, textFixture, type Fixture } from "./utils";

// Dynamic option audit. One test per unread control entry in
// tests/e2e/fixtures/p4r-scope.json. Each test runs the tool with defaults twice (stability),
// then once with the control set to a non-default value, and compares the outputs.
// Control lookup: generic options panel (#option-key), surface chip (Has header, Sort keys),
// or a labelled control inside a surface (label text match).

const WAV = new URL("./fixtures/sample.wav", import.meta.url);
const MP4 = new URL("./fixtures/sample.mp4", import.meta.url);
const JPG = new URL("./fixtures/sample.jpg", import.meta.url);
const RESULTS = fileURLToPath(new URL("../../test-results/p4r", import.meta.url));
const SCOPE = JSON.parse(readFileSync(new URL("./fixtures/p4r-scope.json", import.meta.url), "utf8")) as {
  byTool: Array<{ id: string; unread: string[] }>;
};
const CASES = SCOPE.byTool.flatMap((row) => row.unread.map((key) => ({ slug: row.id, key })));
mkdirSync(RESULTS, { recursive: true });

// Prefill values applied before the control under test, so validation does not block the run.
const PREFILL: Record<string, Record<string, string>> = {
  "image-resize": { width: "120" },
  "batch-resize": { width: "120" },
  "image-convert": { format: "jpeg" },
  "batch-convert": { format: "jpeg" },
};

// per-key prefill. wpm only changes output when focus is reading. fadeOut needs fadeIn 0 on the 3 s clip.
const KEY_PREFILL: Record<string, Record<string, string>> = { wpm: { focus: "reading" }, fadeOut: { fadeIn: "0" } };
async function applyPrefill(page: Page, slug: string, key?: string): Promise<void> {
  for (const [k, v] of Object.entries({ ...(PREFILL[slug] ?? {}), ...(key ? KEY_PREFILL[key] ?? {} : {}) })) {
    const el = page.locator("#option-" + k);
    if ((await el.evaluate((node) => node.tagName)) === "SELECT") await el.selectOption(v);
    else await el.fill(v);
  }
}
const CHIP_TEXT: Record<string, string> = { hasHeader: "Has header", sortKeys: "Sort keys" };

type Alt = { kind: "select" | "toggle" | "number" | "text" | "color" | "password"; value?: string | number };
type Cell = { error?: string; text: string; file: string; bytes: string | null; textSig: string; size: number | null };
type OptionLike = { key: string; label?: string; type: string; default?: unknown; options?: Array<{ value: string | number }>; min?: number; max?: number };
type Inputs = { mode: "none" } | { mode: "text"; text: string } | { mode: "file"; files: Fixture[] } | { mode: "skip"; reason: string };
type Control = { key: string; label?: string; alt: Alt };
type Located = { kind: "direct" | "chip" | "label" | "none"; loc: Locator | null };

function normalize(s: string): string {
  return s
    .replace(/\d+(\.\d+)?\s?(ms|s)\b/g, "T")
    .replace(/\d{4}-\d{2}-\d{2}[T ][\d:.]+Z?/g, "TS")
    .replace(/\s+/g, " ")
    .trim();
}

// Minimal 2x2 RGBA PNG: top-left pixel opaque red, the other three fully transparent.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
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
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function alphaPng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.from([0, 255, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// 3 s mono 8 kHz 16-bit sine. The shared sample.wav is 0.5 s, which hides fade changes.
function longWav(): Buffer {
  const rate = 8000, samples = rate * 3;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12000), i * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function textSampleFor(slug: string): string {
  if (slug === "html-to-markdown") return "<h1>Title</h1><p>Some <strong>bold</strong> text.</p><ul><li>one</li><li>two</li></ul>";
  if (/csv|tsv/.test(slug)) return "name,score\nAnn,3\nBob,7\n";
  if (/json|yaml/.test(slug)) return '{"b":{"d":1,"c":2},"a":[3,2]}';
  if (/markdown/.test(slug)) return "# Title\n\nSome **bold** text.\n\n- one\n- two\n";
  return "Sample line one\nSample line two\n42";
}

function altFor(option: OptionLike): Alt | null {
  switch (option.type) {
    case "select": {
      const alt = (option.options ?? []).find((o) => String(o.value) !== String(option.default));
      return alt ? { kind: "select", value: String(alt.value) } : null;
    }
    case "boolean":
      return { kind: "toggle" };
    case "number":
    case "range": {
      const d = Number(option.default ?? 0);
      const candidates = [d >= 2 ? Math.round(d / 2) : d === 0 ? 1 : d * 2, d + 1, d - 1, (option.min ?? 0) + 1];
      const v = candidates.find((c) => c !== d && (option.min === undefined || c >= option.min) && (option.max === undefined || c <= option.max));
      return v === undefined ? null : { kind: "number", value: v };
    }
    case "text":
    case "textarea": {
      const base = String(option.default ?? "");
      return { kind: "text", value: base ? base + " x" : "p4x" };
    }
    case "color":
      return { kind: "color", value: option.default === "#ff0000" ? "#00ff00" : "#ff0000" };
    case "password":
      return { kind: "password", value: "p4-dyn-pass" };
    default:
      return null;
  }
}

async function inputsFor(slug: string, key: string): Promise<Inputs> {
  const spec = TOOL_BY_ID.get(slug);
  if (!spec) return { mode: "skip", reason: "not in registry" };
  if (spec.input === "none") return { mode: "none" };
  if (spec.input === "text") return { mode: "text", text: textSampleFor(slug) };
  if (spec.input !== "file" && spec.input !== "files") return { mode: "skip", reason: "input " + spec.input };
  const accept = (spec.accepts ?? [])[0] ?? "";
  let one: Fixture;
  if (slug === "audio-volume" || slug === "audio-fade") one = { name: "tone.wav", mimeType: "audio/wav", buffer: longWav() };
  else if (accept.startsWith("video/")) one = { name: "sample.mp4", mimeType: "video/mp4", buffer: readFileSync(MP4) };
  else if (key === "background" && (accept.includes("jpeg") || accept.includes("bmp"))) one = { name: "sample.jpg", mimeType: "image/jpeg", buffer: readFileSync(JPG) };
  else if (key === "background" && accept.startsWith("image/")) one = { name: "alpha.png", mimeType: "image/png", buffer: alphaPng() };
  else if (accept.startsWith("image/")) one = pngFixture("sample.png");
  else if (accept.includes("pdf")) one = await pdfFixture(1, "sample.pdf");
  else if (accept.startsWith("audio/")) one = { name: "sample.wav", mimeType: "audio/wav", buffer: readFileSync(WAV) };
  else if (accept.includes("csv")) one = textFixture("sample.csv", "name,score\nAnn,3\nBob,7\n");
  else if (accept.includes("json")) one = textFixture("sample.json", '{"a":1,"b":[2,3]}');
  else if (accept.includes("svg")) one = textFixture("sample.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="10" height="10"/></svg>');
  else one = textFixture("sample.txt", "Sample text for the tool.\nSecond line.\n");
  return { mode: "file", files: spec.input === "files" ? [one, { ...one, name: "second-" + one.name }] : [one] };
}

// Finds the control for an option key. Returns kind "none" when no control is on the page.
async function locate(page: Page, key: string, label?: string): Promise<Located> {
  const direct = page.locator("#option-" + key);
  if (await direct.count()) return { kind: "direct", loc: direct.first() };
  if (CHIP_TEXT[key]) {
    const chip = page.getByRole("button", { name: CHIP_TEXT[key], exact: true });
    if (await chip.count()) return { kind: "chip", loc: chip.first() };
  }
  if (label) {
    const inner = page.locator("label").filter({ hasText: label }).locator("select, input, textarea").first();
    if (await inner.count()) return { kind: "label", loc: inner };
  }
  return { kind: "none", loc: null };
}

async function applyAlt(loc: Locator, alt: Alt): Promise<void> {
  if (alt.kind === "select") await loc.selectOption(String(alt.value));
  else if (alt.kind === "toggle") await loc.click();
  else await loc.fill(String(alt.value));
}

function sha(s: string): string {
  return createHash("sha1").update(s).digest("hex");
}

// prefillKey applies KEY_PREFILL for the case key on every run, base runs included.
async function execute(page: Page, slug: string, inputs: Inputs, control: Control | null, prefillKey?: string): Promise<Cell> {
  await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(400);
  await applyPrefill(page, slug, prefillKey);
  if (control) {
    const found = await locate(page, control.key, control.label);
    if (!found.loc) throw new Error("control not found: " + control.key);
    await applyAlt(found.loc, control.alt);
  }
  if (inputs.mode === "file") {
    await page.locator('[data-qa="tool-file-input"]').setInputFiles(inputs.files.map((f) => ({ name: f.name, mimeType: f.mimeType, buffer: f.buffer })));
  }
  if (inputs.mode === "text") await page.locator('[data-qa="tool-input"]').fill(inputs.text);
  await page.locator('[data-qa="tool-run"]').first().click();
  try {
    await page.waitForFunction(() => {
      const pane = document.querySelector('[data-qa="tool-output"]');
      return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
    }, null, { timeout: 60000 });
  } catch {
    return { error: "timeout waiting for output", text: "", file: "", bytes: null, textSig: "", size: null };
  }
  const errLoc = page.locator('[data-qa="tool-error"]');
  if (await errLoc.count()) return { error: normalize(await errLoc.first().innerText()), text: "", file: "", bytes: null, textSig: "", size: null };
  const pane = await page.locator('[data-qa="tool-output"]').first().innerText();
  const meta = await page.locator('[data-qa="tool-metadata"]').allInnerTexts();
  const text = normalize([pane, ...meta].join(" | "));
  let bytes: string | null = null;
  let size: number | null = null;
  let file = "";
  const download = page.locator('[data-qa="tool-output-actions"] :is(button, a)', { hasText: "Download" });
  if (await download.count()) {
    try {
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), download.first().click()]);
      file = dl.suggestedFilename();
      const buf = readFileSync(await dl.path());
      size = buf.length;
      bytes = createHash("sha1").update(buf).digest("hex");
    } catch {
      bytes = "download-failed";
    }
  }
  return { text, file, bytes, textSig: sha(text + "\u0000" + file), size };
}

for (const c of CASES) {
  test(c.slug + " :: " + c.key, async ({ page }) => {
    test.setTimeout(300000);
    const result = { slug: c.slug, key: c.key, type: "", kind: "", status: "", detail: "", defaultText: "", changedText: "" };
    try {
      const spec = TOOL_BY_ID.get(c.slug);
      const option = spec?.options?.find((o) => o.key === c.key) as OptionLike | undefined;
      if (!option) {
        // Removed control: it must be absent from the registry (checked above) and not rendered on the page.
        await page.goto("/tools/" + c.slug + "/", { waitUntil: "domcontentloaded" });
        await expect(page.locator("h1").first()).toBeVisible();
        await page.waitForTimeout(400);
        const probes: Record<string, () => Locator> = {
          sortKeys: () => page.getByRole("button", { name: "Sort keys", exact: true }),
          delimiter: () => page.getByLabel("Delimiter", { exact: true }),
          hasHeader: () => page.getByRole("button", { name: "Has header", exact: true }),
        };
        const probe = probes[c.key];
        const rendered = probe ? await probe().count() : -1;
        result.kind = "absent";
        if (rendered === 0) {
          result.status = "pass";
          result.detail = "removed control: not in registry and not rendered";
        } else {
          result.status = "fail";
          result.detail = rendered < 0 ? "no absence probe for key " + c.key : "removed control still rendered";
        }
      } else {
        result.type = option.type;
        await page.goto("/tools/" + c.slug + "/", { waitUntil: "domcontentloaded" });
        await expect(page.locator("h1").first()).toBeVisible();
        await page.waitForTimeout(400);
        await applyPrefill(page, c.slug, c.key);
        const found = await locate(page, c.key, option.label);
        result.kind = found.kind;
        const hasRun = (await page.locator('[data-qa="tool-run"]').count()) > 0;
        const inputs = await inputsFor(c.slug, c.key);
        // focus rows send reading, a non-default value. The select default is all.
        const alt = c.key === "focus" ? ({ kind: "select", value: c.slug === "reading-time" ? "words" : "reading" } as Alt) : altFor(option);
        if (found.kind === "none") {
          result.status = "dead";
          result.detail = "no control on page (not in options panel, surface chip or labelled field)";
        } else if (!hasRun) {
          const surf = await surfaceCase(page, c.slug, c.key, option);
          result.status = surf.status;
          result.detail = surf.detail;
          result.defaultText = surf.defaultText;
          result.changedText = surf.changedText;
        } else if (inputs.mode === "skip") {
          result.status = "skipped";
          result.detail = inputs.reason;
        } else if (!alt) {
          result.status = "skipped";
          result.detail = "no alternative value for type " + option.type;
        } else {
          const control: Control = { key: c.key, label: option.label, alt };
          const a = await execute(page, c.slug, inputs, null, c.key);
          const b = await execute(page, c.slug, inputs, null, c.key);
          const d = await execute(page, c.slug, inputs, control, c.key);
          result.defaultText = a.text.slice(0, 200);
          result.changedText = d.text.slice(0, 200);
          const label = alt.kind + " " + String(alt.value);
          if (a.error || d.error) {
            result.status = "error";
            result.detail = "default: " + (a.error ?? "ok") + " | changed: " + (d.error ?? "ok");
          } else if (a.textSig !== b.textSig) {
            result.status = "unstable";
            result.detail = "default output text or file name differs between two runs";
          } else if (a.textSig !== d.textSig) {
            result.status = "pass";
            result.detail = "text or file name changed with " + label;
          } else if (a.size && b.size && d.size && Math.abs(a.size - b.size) / a.size < 0.02 && Math.abs(d.size - a.size) / a.size > 0.05) {
            result.status = "pass";
            result.detail = "download size changed from " + a.size + " to " + d.size + " bytes with " + label;
          } else if (a.bytes !== null && a.bytes === b.bytes && d.bytes !== a.bytes) {
            result.status = "pass";
            result.detail = "download bytes changed with " + label;
          } else if (a.bytes !== b.bytes) {
            result.status = "fail";
            result.detail = "text and file name unchanged with " + label + "; download bytes differ between default runs (not comparable)";
          } else {
            result.status = "fail";
            result.detail = "output unchanged with " + label;
          }
        }
      }
    } catch (error) {
      result.status = "error";
      result.detail = "exception: " + String((error as Error).message ?? error).slice(0, 300);
    } finally {
      writeFileSync(RESULTS + "/" + c.slug + "__" + c.key + ".json", JSON.stringify(result, null, 2));
    }
    expect(result.status, result.detail).toBe("pass");
  });
}

test("image-effects: Effect select lists 26 effects and changes output", async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("/tools/image-effects/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("#option-effect option")).toHaveCount(26);
  const inputs: Inputs = { mode: "file", files: [pngFixture("tone.png")] };
  const a = await execute(page, "image-effects", inputs, null);
  const d = await execute(page, "image-effects", inputs, { key: "effect", alt: { kind: "select", value: "sepia" } });
  expect(a.error ?? "", "default run error").toBe("");
  expect(d.error ?? "", "sepia run error").toBe("");
  expect(d.textSig, "sepia output must differ from grayscale").not.toBe(a.textSig);
});

test("image-flip: Flip defaults to Horizontal and vertical changes output", async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("/tools/image-flip/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("#option-flip")).toHaveValue("horizontal");
  await expect(page.locator("#option-flip option")).toHaveCount(2);
  const inputs: Inputs = { mode: "file", files: [pngFixture("arrow.png")] };
  const a = await execute(page, "image-flip", inputs, null);
  const d = await execute(page, "image-flip", inputs, { key: "flip", alt: { kind: "select", value: "vertical" } });
  expect(a.error ?? "", "default run error").toBe("");
  expect(d.textSig, "vertical output must differ from horizontal").not.toBe(a.textSig);
});

test("word-counter: focus reading routes to reading-time and changes output", async ({ page }) => {
  test.setTimeout(300000);
  const inputs: Inputs = { mode: "text", text: textSampleFor("word-counter") };
  const a = await execute(page, "word-counter", inputs, null);
  const d = await execute(page, "word-counter", inputs, { key: "focus", alt: { kind: "select", value: "reading" } });
  expect(a.error ?? "", "default run error").toBe("");
  expect(d.error ?? "", "reading run error").toBe("");
  expect(d.textSig, "focus=reading must change output").not.toBe(a.textSig);
});

// ---- Surface drivers for rows without a generic run button (audit v2) ----
const CSV_ROWS = "name,score\nAnn,3\nBob,7\n";
const TSV_ROWS = "name\tscore\nAnn\t3\nBob\t7\n";
const JSON_ROWS = '[{"name":"Ann","score":3},{"name":"Bob","score":7}]';
const JSON_DOC = '{"b":{"d":1,"c":2},"a":[3,2]}';
const JSON_SECOND = '{"a":[2,3],"b":{"c":2,"d":1},"x":1}';
const JSON_PATH_DOC = '{"store":{"books":[{"z":1,"a":2},{"y":3,"b":4}]}}';
type SurfaceOut = { sig: string; fullSig: string; size: number; text: string; fullText: string; error?: string };

function surfaceKind(key: string, option: OptionLike): "calc" | "csv" | "json" | "qr" {
  if (option.type === "number") return "calc";
  if (key === "sortKeys") return "json";
  if (key === "address") return "qr";
  return "csv";
}

function surfaceInput(slug: string): string {
  if (slug === "csv-duplicates") return "name,score\nAnn,3\nAnn,3\nBob,7\n";
  if (slug === "tsv-to-csv") return TSV_ROWS;
  if (slug.startsWith("json-to-")) return JSON_ROWS;
  return CSV_ROWS;
}

// One run through the real UI. alt null means defaults only.
async function surfaceRun(page: Page, slug: string, key: string, option: OptionLike, alt: Alt | null): Promise<SurfaceOut> {
  const kind = surfaceKind(key, option);
  await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(400);
  try {
    let text = "";
    let full = "";
    if (kind === "calc") {
      const field = page.locator("section.finance-calculator label.option-field")
        .filter({ has: page.getByText(option.label ?? key, { exact: true }) })
        .locator("input, select, textarea").first();
      if (alt) await applyAlt(field, alt);
      await page.getByRole("button", { name: "Calculate", exact: true }).click();
      await page.waitForFunction(() => Boolean(document.querySelector("section.finance-calculator .pane--output pre.preview--text, section.finance-calculator .pane--output .output-error")), null, { timeout: 30000 });
      text = await page.locator("section.finance-calculator .pane--output").innerText();
    } else if (kind === "csv") {
      await page.locator('[aria-label="CSV input"]').fill(surfaceInput(slug));
      if (alt && key === "delimiter") await page.getByLabel("Delimiter", { exact: true }).selectOption(String(alt.value));
      if (alt && key === "hasHeader") await page.getByRole("button", { name: "Has header", exact: true }).click();
      await page.locator('[data-qa="feature-csv"] .dsh-feature-toolbar button.btn--primary').click();
      await page.waitForTimeout(500);
      text = await page.$$eval('[data-qa="feature-csv"] pre.dsh-feature-text, [data-qa="feature-csv"] .dsh-feature-html', (nodes) => nodes.map((n) => (n as HTMLElement).innerText).join("\n---\n"));
      text += "\n===SVG===\n" + (await page.$$eval('[data-qa="feature-csv"] svg[role="img"]', (nodes) => nodes.map((n) => n.outerHTML).join("\n")));
    } else if (kind === "json") {
      const pathRow = slug === "json-path" && key === "sortKeys";
      await page.locator('section[aria-label="JSON Studio"] textarea:not([aria-label="Comparison JSON"])').first().fill(pathRow ? JSON_PATH_DOC : JSON_DOC);
      if (pathRow) await page.locator("#jsonpath-query").fill("$.store.books[*]");
      if (slug === "json-diff") await page.getByLabel("Comparison JSON", { exact: true }).fill(JSON_SECOND);
      if (alt) await page.getByRole("button", { name: "Sort keys", exact: true }).click();
      await page.locator('section[aria-label="JSON Studio"] .dsh-feature-toolbar button.btn--primary').click();
      await page.waitForTimeout(500);
      const json = await page.locator('section[aria-label="JSON Studio"] .pane--output').evaluate((n) => {
        const full = (n as HTMLElement).innerText;
        const clone = n.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('div[style*="repeat(6"]').forEach((x) => x.remove());
        return { body: clone.textContent ?? "", full };
      });
      text = json.body;
      full = json.full;
    } else {
      if ((await page.getByLabel("Address", { exact: true }).count()) === 0) await page.getByRole("tab", { name: /vcard|contact/i }).click();
      await page.getByLabel("Full name", { exact: true }).fill("Ann Example");
      if (alt) await page.getByLabel("Address", { exact: true }).fill(String(alt.value));
      await page.locator("section[data-qa='feature-qr'] .pane__actions button.btn--primary").click();
      await page.waitForTimeout(500);
      text = (await page.locator("section[data-qa='feature-qr'] pre.preview--text").innerText()) + "\n" + (await page.locator("section[data-qa='feature-qr'] .feature-surface__stage").innerHTML());
    }
    if (!full) full = text;
    return { sig: sha(text), fullSig: sha(full), size: Buffer.byteLength(text), text, fullText: full };
  } catch (error) {
    return { sig: "", fullSig: "", size: 0, text: "", fullText: "", error: String((error as Error).message ?? error).slice(0, 300) };
  }
}

// Default twice for stability, changed once. Pass only if the output differs from the default.
async function surfaceCase(page: Page, slug: string, key: string, option: OptionLike): Promise<{ status: string; detail: string; defaultText: string; changedText: string }> {
  const alt: Alt | null = key === "delimiter" ? { kind: "select", value: ";" } : key === "hasHeader" || key === "sortKeys" ? { kind: "toggle" } : altFor(option);
  if (!alt) return { status: "skipped", detail: "no alternative value for type " + option.type, defaultText: "", changedText: "" };
  const a = await surfaceRun(page, slug, key, option, null);
  const b = await surfaceRun(page, slug, key, option, null);
  const d = await surfaceRun(page, slug, key, option, alt);
  const label = alt.kind + " " + String(alt.value ?? "");
  const desc = "default sha1 " + a.sig.slice(0, 12) + " size " + a.size + " | changed (" + label + ") sha1 " + d.sig.slice(0, 12) + " size " + d.size;
  const texts = { defaultText: a.text.slice(0, 200), changedText: d.text.slice(0, 200) };
  if (a.error || d.error) return { status: "error", detail: "default: " + (a.error ?? "ok") + " | changed: " + (d.error ?? "ok") + " | " + desc, ...texts };
  if (a.sig !== b.sig) return { status: "unstable", detail: "default output differs between two runs | " + desc, ...texts };
  if (a.sig !== d.sig) return { status: "pass", detail: "output changed with " + label + " | " + desc, ...texts };
  if (a.fullSig !== d.fullSig) return { status: "fail", detail: "body unchanged; only the stats strip changed with " + label + " (dead control) | " + desc, ...texts };
  return { status: "fail", detail: "output unchanged with " + label + " (dead control) | " + desc, ...texts };
}

// Longest side of every image in a download: PNG, JPEG, WebP, or a ZIP of those.
function sizeOfImage(buf: Buffer): [number, number] {
  if (buf.subarray(0, 4).toString("hex") === "89504e47") return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") {
    const fourcc = buf.subarray(12, 16).toString();
    if (fourcc === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (fourcc === "VP8L") { const bits = buf.readUInt32LE(21); return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]; }
    if (fourcc === "VP8X") return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  }
  throw new Error("Unknown image format in download");
}

function downloadedSizes(file: string, name: string): Array<[number, number]> {
  if (!name.endsWith(".zip")) return [sizeOfImage(readFileSync(file))];
  return execFileSync("unzip", ["-Z1", file]).toString().split("\n").filter(Boolean)
    .map((entry) => sizeOfImage(execFileSync("unzip", ["-p", file, entry], { maxBuffer: 100 * 1024 * 1024 })));
}

for (const slug of ["image-compress", "image-optimizer", "batch-compress"]) {
  test(slug + ": Longest side cap changes the output size", async ({ page }) => {
    test.setTimeout(300000);
    // 160 x 120 real fixture. The inline pngFixture() image is 8 x 8, so a 16 px cap cannot change it.
    const sampleFile = join(process.cwd(), "tests/e2e/fixtures/sample.png");
    const run = async (cap?: string): Promise<Array<[number, number]>> => {
      await page.goto("/tools/" + slug + "/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForTimeout(400);
      if (cap) {
        await page.locator("label").filter({ hasText: "Longest side" }).locator("input").first().fill(cap);
        await page.waitForTimeout(300);
      }
      await page.locator('input[type="file"]').first().setInputFiles({ name: "sample.png", mimeType: "image/png", buffer: readFileSync(sampleFile) });
      await page.waitForTimeout(300);
      await page.locator("button.btn--primary").first().click();
      const dl = page.getByRole("button", { name: /download/i }).first();
      await expect(dl).toBeVisible({ timeout: 90000 });
      const [d] = await Promise.all([page.waitForEvent("download"), dl.click()]);
      return downloadedSizes(await d.path(), d.suggestedFilename());
    };
    const longest = ([w, h]: [number, number]) => Math.max(w, h);
    const base = await run();
    const capped = await run("16");
    expect(base.map(longest), "uncapped longest side must be the source 160 px").toEqual([160]);
    expect(capped.map(longest), "capped longest side must be 16 px").toEqual([16]);
  });
}
