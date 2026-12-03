import { drawTextOverlay } from "./helpers/text-overlay";
import { frameCanvas } from "./helpers/geometry";
import { get2d, parseNumber } from "./helpers/canvas";
import { singleImage } from "./helpers/tool-kit";

// Frame screenshots with backgrounds, shadows, annotations and captions.
export default singleImage({
  name: "Screenshot Studio",
  work(canvas, options) {
    const framed = frameCanvas(canvas, {
      padding: parseNumber(options.padding, 28, 0, 300),
      border: parseNumber(options.border, 2, 0, 100),
      borderColor: String(options.borderColor ?? "#1b2430"),
      background: String(options.background ?? "#e9e5dc"),
      radius: parseNumber(options.radius, 14, 0, 300),
      shadowBlur: parseNumber(options.shadowBlur, 40, 0, 200),
      shadowOffsetY: parseNumber(options.shadowY, 18, -200, 200),
    });
    canvas.width = framed.width;
    canvas.height = framed.height;
    get2d(canvas).drawImage(framed, 0, 0);
    const caption = String(options.text ?? options.caption ?? "").trim();
    if (caption) {
      drawTextOverlay(canvas, {
        text: caption,
        position: String(options.position ?? "bottom") as "top" | "bottom" | "center" | "custom",
        fontFamily: String(options.fontFamily ?? "system-ui, sans-serif"),
        fontSize: parseNumber(options.fontSize, 28, 6, 500),
        color: String(options.color ?? "#202733"),
        uppercase: false,
        strokeWidth: 0,
        strokeColor: "#000000",
      });
    }
  },
  metadata: (_canvas, options) => ({ caption: String(options.text ?? options.caption ?? "") }),
});
