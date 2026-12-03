import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { checkCancelled, get2d, parseFormat, parseNumber, report } from "./helpers/canvas";
import { transformCanvas } from "./helpers/geometry";
import { baseName, encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Image Rotator, Image Flipper, Batch Rotate and Rotate/Flip/Crop/Frame.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const mode = String(options.mode ?? "rotate");
  const batch = options.batch === true;
  const files = getFiles(input, 1, batch ? 500 : 1);
  const images = await loadImages(files, ctx.signal, ctx);
  const output: Array<{ name: string; blob: Blob }> = [];
  for (let index = 0; index < images.length; index++) {
    checkCancelled(ctx.signal);
    const image = images[index];
    const transform = transformCanvas(image.canvas, {
      degrees: mode === "flip" ? 0 : parseNumber(options.degrees ?? options.angle, 90, -360, 360),
      flipH: options.flipH === true || options.horizontal === true,
      flipV: options.flipV === true || options.vertical === true,
      background: String(options.background ?? "#ffffff"),
      cropToBounds: options.cropToBounds !== false,
    }, ctx.signal);
    image.canvas.width = transform.width;
    image.canvas.height = transform.height;
    get2d(image.canvas).drawImage(transform, 0, 0);
    output.push(await encodeCanvas(image.canvas, `${baseName(image.name)}-rotated`, parseFormat(options.format, "png"), parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal));
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Transformed ${index + 1}/${images.length}`);
  }
  if (batch || output.length > 1) return { files: [{ name: "transformed-images.zip", blob: await buildZip(output, ctx.signal, ctx) }] };
  return {
    files: output,
    preview: { kind: "image", data: output[0].blob, mime: output[0].blob.type, caption: output[0].name },
    metadata: { mode, degrees: parseNumber(options.degrees ?? options.angle, 90, -360, 360), flipH: options.flipH === true, flipV: options.flipV === true },
  };
};
export default impl;
