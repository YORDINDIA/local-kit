import type { ToolImplementation } from "../../core/types";
import { parseFormat, parseNumber, report } from "./helpers/canvas";
import { combineCanvas, stitchCanvas, type Layout } from "./helpers/geometry";
import { encodeCanvas, multiImage } from "./helpers/tool-kit";

// Image Combiner plus both screenshot-stitch presets (axis: vertical/horizontal).
const impl: ToolImplementation = multiImage({
  name: "Image Combiner",
  min: 2,
  async work(images, options, _input, ctx, signal) {
    const axis = String(options.axis ?? "");
    const captions = Array.isArray(options.captions) ? options.captions.map(String) : undefined;
    let combined;
    if (axis === "vertical" || axis === "horizontal") {
      combined = stitchCanvas(images.map((image) => image.canvas), axis, parseNumber(options.overlap, 0, 0, 0.9), String(options.background ?? "#ffffff"));
    } else {
      const layout = String(options.layout ?? "grid") as Layout;
      combined = combineCanvas(images.map((image) => image.canvas), {
        layout,
        gap: parseNumber(options.gap, 12, 0, 200),
        padding: parseNumber(options.padding, 12, 0, 200),
        columns: parseNumber(options.columns, layout === "horizontal" ? images.length : 3, 1, 20),
        background: String(options.background ?? "#f7f4ed"),
        captions,
        fontSize: parseNumber(options.fontSize, 18, 6, 200),
        textColor: String(options.textColor ?? "#202733"),
        maxCell: parseNumber(options.maxCell, 0, 0, 8000),
      });
    }
    report(ctx, 80, "Layout built");
    const file = await encodeCanvas(combined, "combined-image", parseFormat(options.format, "png"), parseNumber(options.quality, 0.95, 0.01, 1), signal);
    return {
      files: [file],
      preview: { kind: "image", data: file.blob, mime: file.blob.type, caption: file.name },
      metadata: { images: images.length, axis: axis || "grid", width: combined.width, height: combined.height },
    };
  },
});
export default impl;
