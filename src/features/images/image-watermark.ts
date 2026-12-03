import { drawTextOverlay, drawWatermark } from "./helpers/text-overlay";
import { parseNumber } from "./helpers/canvas";
import { singleImage } from "./helpers/tool-kit";

// Image Watermark and Add Text to Image (mode: text).
export default singleImage({
  name: "Image Watermark",
  work(canvas, options) {
    const text = String(options.text ?? options.watermark ?? "").trim();
    if (!text) throw new Error("Enter watermark text.");
    const common = {
      text,
      fontFamily: String(options.fontFamily ?? "Arial, sans-serif"),
      fontSize: parseNumber(options.fontSize, Math.max(20, canvas.width * 0.055), 1, 2000),
      color: String(options.color ?? "#ffffff"),
      strokeColor: String(options.strokeColor ?? "#111111"),
      strokeWidth: parseNumber(options.strokeWidth, 1, 0, 100),
      opacity: parseNumber(options.opacity, 0.35, 0, 1),
      rotation: parseNumber(options.rotation, -30, -360, 360),
      bold: options.bold !== false,
    };
    if (String(options.mode ?? "") === "text") {
      drawTextOverlay(canvas, {
        ...common,
        opacity: parseNumber(options.opacity, 1, 0, 1),
        position: (String(options.position ?? "bottom") as "top" | "bottom" | "center" | "custom"),
        x: Number(options.x), y: Number(options.y),
        background: String(options.background ?? ""),
        backgroundOpacity: parseNumber(options.backgroundOpacity, 0.7, 0, 1),
        uppercase: options.uppercase !== false,
        rotation: parseNumber(options.rotation, 0, -360, 360),
      });
    } else {
      drawWatermark(canvas, text, { ...common, tile: options.tile !== false, spacing: parseNumber(options.spacing, 0, 0, 2000) });
    }
  },
  metadata: (_canvas, options) => ({ text: String(options.text ?? options.watermark ?? ""), mode: String(options.mode ?? "tile") }),
});
