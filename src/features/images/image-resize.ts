import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { get2d, parseFormat, parseNumber, report } from "./helpers/canvas";
import { resizeCanvas } from "./helpers/geometry";
import { baseName, encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

function targetSize(width: number, height: number, options: Record<string, unknown>): { w: number; h: number } {
  const percent = Number(options.percent);
  if (Number.isFinite(percent) && percent > 0) {
    return { w: Math.max(1, Math.round(width * percent / 100)), h: Math.max(1, Math.round(height * percent / 100)) };
  }
  const requestedW = Number(options.width);
  const requestedH = Number(options.height);
  // lockAspect defaults to on. Lock on with both sides: fit inside the box. Lock off with one side:
  // the missing side keeps the source size, so the output changes with the toggle.
  const lock = options.lockAspect !== false;
  const hasW = Number.isFinite(requestedW) && requestedW > 0;
  const hasH = Number.isFinite(requestedH) && requestedH > 0;
  if (hasW && hasH) {
    if (!lock) return { w: Math.round(requestedW), h: Math.round(requestedH) };
    const scale = Math.min(requestedW / width, requestedH / height);
    return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
  }
  if (hasW) {
    return { w: Math.round(requestedW), h: lock ? Math.max(1, Math.round(height * requestedW / width)) : height };
  }
  if (hasH) {
    return { w: lock ? Math.max(1, Math.round(width * requestedH / height)) : width, h: Math.round(requestedH) };
  }
  const maxSide = Number(options.maxSide);
  if (Number.isFinite(maxSide) && maxSide > 0) {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
  }
  throw new Error("Enter a width, a height, a percentage or a maximum side length.");
}

// Image Resizer and Batch Resize share this module; `batch` is a catalog preset.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const batch = options.batch === true;
  const files = getFiles(input, 1, batch ? 500 : 1);
  const images = await loadImages(files, ctx.signal, ctx);
  const mode = String(options.mode ?? "cover") as "cover" | "contain" | "stretch";
  const background = String(options.background ?? "#ffffff");
  const outputs: Array<{ name: string; blob: Blob }> = [];
  const sizes: string[] = [];
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    const { w, h } = targetSize(image.canvas.width, image.canvas.height, options);
    if (w > 16384 || h > 16384) throw new Error(`Target size ${w}×${h} exceeds the 16384px canvas limit.`);
    const resized = resizeCanvas(image.canvas, w, h, mode, background, ctx.signal);
    image.canvas.width = resized.width;
    image.canvas.height = resized.height;
    get2d(image.canvas).drawImage(resized, 0, 0);
    sizes.push(`${w}×${h}`);
    outputs.push(await encodeCanvas(image.canvas, `${baseName(image.name)}-resized`, parseFormat(options.format, "png"), parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal));
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Resized ${index + 1}/${images.length}`);
  }
  if (outputs.length > 1) return { files: [{ name: "resized-images.zip", blob: await buildZip(outputs, ctx.signal, ctx) }], metadata: { sizes: sizes.join(", ") } };
  return {
    files: outputs,
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { width: images[0].canvas.width, height: images[0].canvas.height, aspect: `${images[0].canvas.width}:${images[0].canvas.height}` },
  };
};
export default impl;
