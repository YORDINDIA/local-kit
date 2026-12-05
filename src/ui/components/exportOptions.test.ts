import { describe, expect, it } from "vitest";
import type { ToolResult, ToolSpec } from "../../core/types";
import { buildExportOptions } from "./exportOptions";

const spec = { id: "check-tool", name: "Check tool", exports: ["png", "webp"] } as unknown as ToolSpec;
const result = {
  files: [{ name: "result.png", blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }) }],
} as unknown as ToolResult;

describe("buildExportOptions encode support", () => {
  it("offers webp when the browser can encode it", () => {
    const formats = buildExportOptions(spec, result, { avif: true, webp: true })
      .filter((option) => option.kind === "format")
      .map((option) => option.format);
    expect(formats).toContain("webp");
  });

  it("drops webp when the browser cannot encode it", () => {
    const options = buildExportOptions(spec, result, { avif: true, webp: false });
    expect(options.some((option) => option.format === "webp")).toBe(false);
    expect(options.some((option) => option.format === "png" && option.kind === "file")).toBe(true);
  });

  it("keeps webp by default when no support object is passed", () => {
    const options = buildExportOptions(spec, result);
    expect(options.some((option) => option.format === "webp")).toBe(true);
  });
});

describe("buildExportOptions duplicate formats", () => {
  it("lists a ZIP once when the result already carries the ZIP file", () => {
    const zipSpec = { id: "batch-convert", name: "Batch convert", exports: ["zip"] } as unknown as ToolSpec;
    const zipResult = {
      files: [{ name: "converted.zip", blob: new Blob([new Uint8Array([80, 75, 3, 4])], { type: "application/zip" }) }],
    } as unknown as ToolResult;
    const formats = buildExportOptions(zipSpec, zipResult).map((option) => option.format);
    expect(formats).toEqual(["zip"]);
  });

  it("lists a JPEG once when the result already carries the JPG file", () => {
    const jpegSpec = { id: "image-convert", name: "Image convert", exports: ["jpeg"] } as unknown as ToolSpec;
    const jpegResult = {
      files: [{ name: "converted.jpg", blob: new Blob([new Uint8Array([255, 216, 255, 224])], { type: "image/jpeg" }) }],
    } as unknown as ToolResult;
    const options = buildExportOptions(jpegSpec, jpegResult);
    expect(options.map((option) => [option.kind, option.format, option.label])).toEqual([["file", "jpeg", "converted.jpg"]]);
  });

  it("lists a JPEG once when the file extension is upper case", () => {
    const jpegSpec = { id: "image-convert", name: "Image convert", exports: ["jpeg"] } as unknown as ToolSpec;
    const upper = {
      files: [{ name: "CONVERTED.JPG", blob: new Blob([new Uint8Array([255, 216, 255, 224])], { type: "image/jpeg" }) }],
    } as unknown as ToolResult;
    const options = buildExportOptions(jpegSpec, upper);
    expect(options.map((option) => [option.kind, option.format])).toEqual([["file", "jpeg"]]);
  });

  it("lists each real file once and skips a format the result does not carry", () => {
    const multiSpec = { id: "multi", name: "Multi", exports: ["png", "webp", "zip"] } as unknown as ToolSpec;
    const multi = {
      files: [
        { name: "a.png", blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }) },
        { name: "b.webp", blob: new Blob([new Uint8Array([82, 73, 70, 70])], { type: "image/webp" }) },
      ],
    } as unknown as ToolResult;
    const options = buildExportOptions(multiSpec, multi);
    expect(options.map((option) => [option.kind, option.format])).toEqual([["file", "png"], ["file", "webp"]]);
  });

  it("keeps the PNG option when the file name has no extension", () => {
    const pngSpec = { id: "image-convert", name: "Image convert", exports: ["png"] } as unknown as ToolSpec;
    const noExt = {
      files: [{ name: "output", blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }) }],
    } as unknown as ToolResult;
    const options = buildExportOptions(pngSpec, noExt);
    expect(options.map((option) => [option.kind, option.format])).toEqual([["file", "file"], ["format", "png"]]);
  });
});
