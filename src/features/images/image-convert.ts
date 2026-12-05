import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { parseFormat, parseNumber, report, requireEncodeFormat } from "./helpers/canvas";
import { canvasSize, canvasToBlob, checkCancelled, get2d, makeCanvas, type CanvasLike } from "./helpers/canvas";
import { cssColor } from "./helpers/color";
import { baseName, getFiles, loadImages } from "./helpers/tool-kit";

// Paints the canvas onto a solid colour, so transparent pixels become that colour.
function flattenOn(canvas: CanvasLike, color: string): CanvasLike {
  const { width, height } = canvasSize(canvas);
  const out = makeCanvas(width, height);
  const context = get2d(out);
  context.fillStyle = cssColor(color, "#ffffff");
  context.fillRect(0, 0, width, height);
  context.drawImage(canvas as CanvasImageSource, 0, 0);
  return out;
}

// Image Converter plus every JPG/PNG/WebP/AVIF/BMP/GIF format-pair alias.
// The `from` preset records the source; decoding is always capability-checked.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const batch = options.batch === true;
  const files = getFiles(input, 1, batch ? 500 : 1);
  const target = parseFormat(options.to ?? options.format, "png");
  await requireEncodeFormat(target);
  const images = await loadImages(files, ctx.signal, ctx);
  const quality = parseNumber(options.quality, 0.95, 0.01, 1);
  const output: Array<{ name: string; blob: Blob }> = [];
  const mismatches: string[] = [];
  for (let index = 0; index < images.length; index++) {
    checkCancelled(ctx.signal);
    const image = images[index];
    const declared = String(options.from ?? "").toLowerCase();
    if (declared && !image.file.type.includes(declared) && !image.name.toLowerCase().endsWith(`.${declared}`)) {
      mismatches.push(image.name);
    }
    const source = target === "jpeg" || target === "bmp" ? flattenOn(image.canvas, String(options.background ?? "#ffffff")) : image.canvas;
    const blob = await canvasToBlob(source, target, quality, ctx.signal);
    output.push({ name: `${baseName(image.name)}.${target === "jpeg" ? "jpg" : target}`, blob });
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Converted ${index + 1}/${images.length}`);
  }
  if (batch || output.length > 1) {
    return { files: [{ name: `converted-${target}.zip`, blob: await buildZip(output, ctx.signal, ctx) }] };
  }
  return {
    files: output,
    preview: { kind: "image", data: output[0].blob, mime: output[0].blob.type, caption: output[0].name },
    metadata: { from: String(options.from ?? "auto"), to: target, files: output.length },
    notice: mismatches.length ? `Source format differed from the selected "from" format for: ${mismatches.join(", ")}.` : undefined,
  };
};
export default impl;
