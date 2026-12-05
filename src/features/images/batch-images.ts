import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { get2d, parseNumber, report } from "./helpers/canvas";
import { resizeCanvas } from "./helpers/geometry";
import { baseName, encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

const BATCH_FORMATS = ["webp", "png", "jpeg"] as const;
type BatchFormat = (typeof BATCH_FORMATS)[number];

/** Reads the `format` option. Accepts webp (default), png, jpeg (jpg alias). Any other value uses webp. */
export function batchFormat(value: unknown): BatchFormat {
  const raw = String(value ?? "").trim().toLowerCase().replace(/^image\//, "").replace("jpg", "jpeg");
  return (BATCH_FORMATS as readonly string[]).includes(raw) ? (raw as BatchFormat) : "webp";
}

// Batch Image Processor: resize, convert and compress many images to a ZIP.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const files = getFiles(input, 1, 1000);
  const images = await loadImages(files, ctx.signal, ctx);
  const format = batchFormat(options.format);
  const quality = parseNumber(options.quality, 0.85, 0.01, 1);
  const width = Number(options.width), height = Number(options.height);
  const outputs: Array<{ name: string; blob: Blob }> = [];
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    if (Number.isFinite(width) && width > 0) {
      const targetW = Math.round(width);
      const targetH = Number.isFinite(height) && height > 0 ? Math.round(height) : Math.round(image.canvas.height * targetW / image.canvas.width);
      const resized = resizeCanvas(image.canvas, targetW, targetH, "cover", "#ffffff", ctx.signal);
      image.canvas.width = resized.width;
      image.canvas.height = resized.height;
      get2d(image.canvas).drawImage(resized, 0, 0);
    }
    outputs.push(await encodeCanvas(image.canvas, `${baseName(image.name)}-processed`, format, quality, ctx.signal));
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Processed ${index + 1}/${images.length}`);
  }
  const zip = await buildZip(outputs, ctx.signal, ctx);
  return {
    files: [{ name: "processed-images.zip", blob: zip }, ...outputs],
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { images: images.length, format, quality, zipBytes: zip.size },
  };
};
export default impl;
