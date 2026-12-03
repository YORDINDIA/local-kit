import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { get2d, parseFormat, parseNumber, report } from "./helpers/canvas";
import { cropCanvas, fitRect, parseAspect, type Rect } from "./helpers/geometry";
import { baseName, encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

function resolveRect(width: number, height: number, options: Record<string, unknown>): Rect {
  const aspect = parseAspect(options.aspect);
  const fit = aspect ? fitRect(width, height, aspect) : { x: 0, y: 0, width, height };
  const rawX = options.x === undefined ? fit.x : Number(options.x);
  const rawY = options.y === undefined ? fit.y : Number(options.y);
  let w = options.width === undefined ? fit.width : Number(options.width);
  let h = options.height === undefined ? fit.height : Number(options.height);
  const normalise = (value: number, size: number) => value > 0 && value <= 1 ? Math.round(value * size) : Math.round(value);
  w = normalise(w, width);
  h = normalise(h, height);
  const x = Math.max(0, Math.min(width - 1, normalise(rawX, width)));
  const y = Math.max(0, Math.min(height - 1, normalise(rawY, height)));
  w = Math.max(1, Math.min(width - x, w));
  h = Math.max(1, Math.min(height - y, h));
  return { x, y, width: w, height: h };
}

// Image Cropper and Batch Crop to Ratio.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const batch = options.batch === true;
  const files = getFiles(input, 1, batch ? 500 : 1);
  const images = await loadImages(files, ctx.signal, ctx);
  const outputs: Array<{ name: string; blob: Blob }> = [];
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    const rect = resolveRect(image.canvas.width, image.canvas.height, options);
    const cropped = cropCanvas(image.canvas, rect);
    image.canvas.width = cropped.width;
    image.canvas.height = cropped.height;
    get2d(image.canvas).drawImage(cropped, 0, 0);
    outputs.push(await encodeCanvas(image.canvas, `${baseName(image.name)}-cropped`, parseFormat(options.format, "png"), parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal));
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Cropped ${index + 1}/${images.length}`);
  }
  if (batch || outputs.length > 1) return { files: [{ name: "cropped-images.zip", blob: await buildZip(outputs, ctx.signal, ctx) }] };
  return {
    files: outputs,
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { width: images[0].canvas.width, height: images[0].canvas.height },
  };
};
export default impl;
