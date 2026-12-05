import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { TOOL_BY_ID } from "../../src/core/registry";
import type { ToolImplementation, ToolRunContext, ToolSpec } from "../../src/core/types";
import encryptFile from "../../src/features/files/encrypt-file";
import pdfAnnotate from "../../src/features/pdf/pdf-annotate";
import pdfUnlock from "../../src/features/pdf/pdf-unlock";
import colorBlind from "../../src/features/images/image-color-blindness";
import { applyEffectToPixels, effectStrength } from "../../src/features/images/helpers/effects";
import { resolveFlip } from "../../src/features/images/image-rotate";

// Each row runs its impl with the option values the registry declares.
const ctx: ToolRunContext = { signal: new AbortController().signal, onProgress: () => {} };
const SAMPLE_PDF = new URL("../e2e/fixtures/sample.pdf", import.meta.url);

function sample(): File {
  return new File([readFileSync(SAMPLE_PDF)], "sample.pdf", { type: "application/pdf" });
}

function spec(slug: string): ToolSpec {
  const found = TOOL_BY_ID.get(slug);
  if (!found) throw new Error("missing tool " + slug);
  return found;
}

function run(slug: string, impl: ToolImplementation, options: Record<string, unknown>, extra: { files?: File[]; text?: string } = {}) {
  // Same merge rule as runner.ts mergedOptions: preset first, then user values.
  return impl({ ...extra, options: { ...(spec(slug).preset ?? {}), ...options } }, ctx);
}

function declared(slug: string): Map<string, string> {
  return new Map((spec(slug).options ?? []).map((o) => [o.key, o.type]));
}

async function bytesOf(blob: Blob): Promise<Buffer> {
  return Buffer.from(await blob.arrayBuffer());
}

describe("Registry declarations", () => {
  it("docx and pptx to PDF take one file, not text", () => {
    expect(spec("docx-to-pdf").input).toBe("file");
    expect(spec("docx-to-pdf").accepts).toEqual([".docx"]);
    expect(spec("pptx-to-pdf").input).toBe("file");
    expect(spec("pptx-to-pdf").accepts).toEqual([".pptx"]);
  });

  it("audio joiner and image transform take several files", () => {
    expect(spec("audio-joiner").input).toBe("files");
    expect(spec("audio-joiner").multiple).toBe(true);
    expect(spec("image-transform").input).toBe("files");
    expect(spec("image-transform").multiple).toBe(true);
  });

  it("image effects preset uses a valid effect name", () => {
    expect(spec("image-effects").preset).toEqual({ effect: "grayscale" });
  });

  it("text rows declare their text field", () => {
    expect(declared("image-watermark").get("text")).toBe("text");
    expect(declared("add-text-to-image").get("text")).toBe("text");
    expect(declared("add-caption").get("caption")).toBe("text");
    expect(declared("meme-generator").get("topText")).toBe("text");
    expect(declared("meme-generator").get("bottomText")).toBe("text");
    expect(declared("pdf-annotate").get("text")).toBe("text");
    expect(declared("pdf-annotate").get("x")).toBe("number");
    expect(declared("pdf-annotate").get("y")).toBe("number");
    expect(declared("pdf-sign").get("name")).toBe("text");
    expect(declared("pdf-sign").get("x")).toBe("number");
    expect(declared("pdf-sign").get("y")).toBe("number");
  });

  it("colour-blindness simulator declares its type select and takes colour text", () => {
    expect(declared("color-blindness-simulator").get("type")).toBe("select");
    expect(spec("color-blindness-simulator").input).toBe("text");
  });

  it("password rows use the password type", () => {
    expect(declared("encrypt-file").get("password")).toBe("password");
    expect(declared("decrypt-file").get("password")).toBe("password");
    expect(declared("pdf-protect").get("password")).toBe("password");
    expect(declared("pdf-change-password").get("currentPassword")).toBe("password");
    expect(declared("pdf-change-password").get("password")).toBe("password");
    expect(declared("pdf-restrict").get("currentPassword")).toBe("password");
    expect(declared("pdf-restrict").get("ownerPassword")).toBe("password");
    expect(declared("pdf-restrict").get("allowPrinting")).toBe("boolean");
  });

  it("image redact declares four region numbers", () => {
    for (const key of ["x", "y", "width", "height"]) expect(declared("image-redact").get(key)).toBe("number");
  });
});

describe("option wiring", () => {
  const sourcePixels = () => new Uint8ClampedArray([200, 80, 40, 255, 10, 120, 230, 255]);
  const pixelRun = (effect: string, strength?: number) => {
    const data = sourcePixels();
    applyEffectToPixels(data, 2, 1, effect, { strength });
    return Array.from(data);
  };

  it("intensity and look map to one strength value", () => {
    expect(effectStrength({})).toBe(1);
    expect(effectStrength({ intensity: 100, preset: "default" })).toBe(1);
    expect(effectStrength({ intensity: 50, preset: "default" })).toBe(0.5);
    expect(effectStrength({ intensity: 100, preset: "subtle" })).toBe(0.5);
    expect(effectStrength({ intensity: 100, preset: "strong" })).toBe(1.5);
    expect(effectStrength({ intensity: 0, preset: "strong" })).toBe(0);
  });

  it("each strength value changes the grayscale output", () => {
    const outputs = [0, 0.5, 1, 1.5].map((s) => pixelRun("grayscale", s).join(","));
    expect(new Set(outputs).size).toBe(4);
  });

  it("strength 1 matches the unscaled effect, strength 0 returns the source", () => {
    expect(pixelRun("sepia", 1)).toEqual(pixelRun("sepia", undefined));
    expect(pixelRun("invert", 0)).toEqual(Array.from(sourcePixels()));
  });

  it("strength never changes alpha", () => {
    expect(pixelRun("grayscale", 1.5).filter((_, i) => i % 4 === 3)).toEqual([255, 255]);
  });

  it("flip select and boolean keys resolve to flip flags", () => {
    expect(resolveFlip({ flip: "none" }, "rotate")).toEqual({ flipH: false, flipV: false });
    expect(resolveFlip({ flip: "horizontal" }, "rotate")).toEqual({ flipH: true, flipV: false });
    expect(resolveFlip({ flip: "vertical" }, "rotate")).toEqual({ flipH: false, flipV: true });
    expect(resolveFlip({ flipH: true }, "transform")).toEqual({ flipH: true, flipV: false });
    expect(resolveFlip({ flip: "none" }, "flip")).toEqual({ flipH: true, flipV: false });
  });

  it("palette output: text and json bytes, no file", async () => {
    const res = await run("color-blindness-simulator", colorBlind, { type: "deuteranopia" }, { text: "#ff6b6b\n#2e8f96" });
    const text = res.text ?? "";
    const textBytes = new TextEncoder().encode(text).length;
    const jsonBytes = new TextEncoder().encode(JSON.stringify(res.json)).length;
    expect(textBytes).toBeGreaterThan(0);
    expect(jsonBytes).toBeGreaterThan(0);
    expect(res.files).toBeUndefined();
    expect(text.split("\n")).toHaveLength(2);
  });

  it("registry copy and exports match the palette output", () => {
    const t = spec("color-blindness-simulator");
    expect(t.input).toBe("text");
    expect(t.description).not.toMatch(/image/i);
    expect(t.keywords).not.toContain("images");
    expect(t.exports).toEqual(["txt", "json"]);
  });

  it("no tool keeps an unread wrap control, and image-effects intensity defaults to 50", () => {
    const withWrap = [...TOOL_BY_ID.values()].filter((t) => (t.options ?? []).some((o) => o.key === "wrap"));
    expect(withWrap.map((t) => t.id)).toEqual([]);
    expect(spec("docx-to-pdf").options).toBeUndefined();
    expect(spec("pptx-to-pdf").options).toBeUndefined();
    expect(spec("image-effects").options?.find((o) => o.key === "intensity")?.default).toBe(50);
  });
});

describe("Impl runs with option values", () => {
  it("encrypt-file and decrypt-file round-trip with a password", async () => {
    const original = readFileSync(SAMPLE_PDF);
    const enc = await run("encrypt-file", encryptFile, { password: "correct horse 1" }, { files: [sample()] });
    const encBlob = enc.files![0].blob;
    expect(encBlob.size).toBeGreaterThan(original.length);
    const encFile = new File([encBlob], "sample.pdf.enc");
    const dec = await run("decrypt-file", encryptFile, { password: "correct horse 1" }, { files: [encFile] });
    expect(Buffer.compare(await bytesOf(dec.files![0].blob), original)).toBe(0);
  });

  it("decrypt-file rejects a wrong password", async () => {
    const enc = await run("encrypt-file", encryptFile, { password: "right-one" }, { files: [sample()] });
    const encFile = new File([enc.files![0].blob], "sample.pdf.enc");
    await expect(run("decrypt-file", encryptFile, { password: "wrong-one" }, { files: [encFile] })).rejects.toBeTruthy();
  });

  it("colour-blindness palette mode simulates each colour line", async () => {
    const res = await run("color-blindness-simulator", colorBlind, { type: "protanopia" }, { text: "#ff0000\n#00ff00" });
    expect(res.json).toMatchObject({ type: "protanopia" });
    expect((res.json as { rows: unknown[] }).rows).toHaveLength(2);
    expect(res.text).toContain("->");
  });

  it("pdf-annotate annotate mode places a note from text, x and y", async () => {
    const res = await run("pdf-annotate", pdfAnnotate, { text: "Reviewed", x: 60, y: 120 }, { files: [sample()] });
    const out = res.files![0];
    expect(out.name).toMatch(/annotated\.pdf$/);
    expect((await bytesOf(out.blob)).subarray(0, 4).toString("latin1")).toBe("%PDF");
  });

  it("pdf-sign places a drawn signature from name, x and y", async () => {
    const res = await run("pdf-sign", pdfAnnotate, { name: "Jane Doe", x: 60, y: 80 }, { files: [sample()] });
    expect(res.files![0].name).toMatch(/signed\.pdf$/);
  });

  it("pdf-protect encrypts with the open password", async () => {
    const res = await run("pdf-protect", pdfUnlock, { password: "open-pass-1", allowPrinting: true, allowCopying: true, allowEditing: true }, { files: [sample()] });
    expect(Buffer.from(await bytesOf(res.files![0].blob)).toString("latin1")).toContain("/Encrypt");
  });

  it("pdf-change-password needs the current password and sets a new one", async () => {
    const protectedRes = await run("pdf-protect", pdfUnlock, { password: "open-pass-1" }, { files: [sample()] });
    const pdf = new File([protectedRes.files![0].blob], "protected.pdf", { type: "application/pdf" });
    const changed = await run("pdf-change-password", pdfUnlock, { currentPassword: "open-pass-1", password: "open-pass-2" }, { files: [pdf] });
    expect(Buffer.from(await bytesOf(changed.files![0].blob)).toString("latin1")).toContain("/Encrypt");
    await expect(run("pdf-change-password", pdfUnlock, { currentPassword: "not-it", password: "x-y-z" }, { files: [pdf] })).rejects.toThrow(/current password is wrong/);
  });

  it("pdf-restrict requires an owner password and writes permissions", async () => {
    const res = await run("pdf-restrict", pdfUnlock, { currentPassword: "", ownerPassword: "owner-1", allowPrinting: true, allowCopying: false, allowEditing: false }, { files: [sample()] });
    expect(Buffer.from(await bytesOf(res.files![0].blob)).toString("latin1")).toContain("/Encrypt");
    await expect(run("pdf-restrict", pdfUnlock, { currentPassword: "", ownerPassword: "" }, { files: [sample()] })).rejects.toThrow(/owner password/);
  });
});

