import { drawMeme, drawTextOverlay } from "./helpers/text-overlay";
import { parseNumber } from "./helpers/canvas";
import { singleImage } from "./helpers/tool-kit";

// Meme Generator and Add Caption (mode: caption).
export default singleImage({
  name: "Meme Generator",
  work(canvas, options) {
    const mode = String(options.mode ?? "meme");
    const top = String(options.topText ?? options.top ?? "");
    const bottom = String(options.bottomText ?? options.bottom ?? "");
    const caption = String(options.caption ?? options.text ?? "");
    const shared = {
      fontFamily: String(options.fontFamily ?? "Impact, Arial Black, sans-serif"),
      fontSize: parseNumber(options.fontSize, Math.max(28, canvas.height * 0.08), 1, 2000),
      color: String(options.color ?? "#ffffff"),
      strokeColor: String(options.strokeColor ?? "#111111"),
      strokeWidth: parseNumber(options.strokeWidth, canvas.height * 0.008, 0, 100),
      bold: options.bold !== false,
      maxWidth: parseNumber(options.maxWidth, canvas.width * 0.92, 20, canvas.width * 2),
    };
    if (mode === "caption") {
      if (!caption.trim()) throw new Error("Enter a caption.");
      drawTextOverlay(canvas, {
        ...shared,
        text: caption,
        position: String(options.position ?? "bottom") as "top" | "bottom" | "center" | "custom",
        background: String(options.background ?? "#111827"),
        backgroundOpacity: parseNumber(options.backgroundOpacity, 0.85, 0, 1),
        fontSize: parseNumber(options.fontSize, Math.max(18, canvas.height * 0.05), 1, 2000),
        uppercase: false,
      });
    } else {
      if (!top.trim() && !bottom.trim()) throw new Error("Enter top and/or bottom meme text.");
      drawMeme(canvas, top, bottom, shared);
    }
  },
  metadata: (_canvas, options) => ({ mode: String(options.mode ?? "meme") }),
});
