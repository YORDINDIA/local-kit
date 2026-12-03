import type { ToolImplementation } from "../../core/types";
import { parseNumber } from "./helpers/canvas";
import { combineCanvas } from "./helpers/geometry";
import { encodeCanvas, multiImage } from "./helpers/tool-kit";

// Captioned grid of many images, packaged as a single image file.
const impl: ToolImplementation = multiImage({
  name: "Contact Sheet",
  min: 1,
  max: 500,
  async work(images, options, _input, ctx, signal) {
    const columns = Math.max(1, Math.min(20, Math.round(parseNumber(options.columns, 4, 1, 20))));
    const captions = options.captions === false ? undefined : images.map((image) => image.name);
    const sheet = combineCanvas(images.map((image) => image.canvas), {
      layout: "grid",
      columns,
      gap: parseNumber(options.gap, 12, 0, 100),
      padding: parseNumber(options.padding, 16, 0, 100),
      background: String(options.background ?? "#f7f4ed"),
      captions,
      fontSize: parseNumber(options.fontSize, 16, 6, 100),
      textColor: String(options.textColor ?? "#202733"),
      maxCell: parseNumber(options.cellSize, 360, 40, 4000),
    });
    ctx.onProgress?.(85, "Sheet laid out");
    const blob = await encodeCanvas(sheet, "contact-sheet", "png", 1, signal);
    return {
      files: [blob],
      preview: { kind: "image", data: blob.blob, mime: blob.blob.type, caption: blob.name },
      metadata: { images: images.length, columns, rows: Math.ceil(images.length / columns), width: sheet.width, height: sheet.height },
    };
  },
});
export default impl;
