import type { ToolImplementation } from "../../core/types";
import { colorKey, extractSignature, greenScreen } from "./helpers/background";
import { cropCanvas } from "./helpers/geometry";
import { get2d, parseNumber } from "./helpers/canvas";
import { singleImage } from "./helpers/tool-kit";

// Remove Solid Background plus the white, signature and green-screen presets.
export default singleImage({
  name: "Remove Background",
  defaultFormat: "png",
  async work(canvas, options, _input, ctx, signal) {
    const mode = String(options.mode ?? "solid");
    let result: { changed: number; total: number } = { changed: 0, total: canvas.width * canvas.height };
    if (mode === "green") {
      await greenScreen(canvas, String(options.key ?? "green") as "green" | "blue" | "custom", String(options.color ?? "#00ff00"), parseNumber(options.tolerance, 60, 0, 200), parseNumber(options.feather, 30, 0, 200), signal, ctx);
    } else if (mode === "signature") {
      const found = await extractSignature(canvas, parseNumber(options.threshold, 170, 0, 255), parseNumber(options.tolerance, 45, 0, 200), signal, ctx);
      if (!found.found) throw new Error("No signature-like ink was found. Use a well-lit photo of dark handwriting on a light sheet.");
      if (found.bounds) {
        const cropped = cropCanvas(canvas, found.bounds);
        canvas.width = cropped.width;
        canvas.height = cropped.height;
        get2d(canvas).drawImage(cropped, 0, 0);
      }
    } else {
      result = await colorKey(canvas, {
        color: mode === "white" ? String(options.color ?? "#ffffff") : String(options.color ?? "#ffffff"),
        tolerance: parseNumber(options.tolerance, mode === "white" ? 32 : 40, 0, 200),
        feather: parseNumber(options.feather, 12, 0, 200),
        contiguous: options.contiguous === true,
      }, signal, ctx);
    }
    ctx.onProgress?.(100, "Background removed");
    void result;
  },
  metadata: (_canvas, options) => ({ mode: String(options.mode ?? "solid") }),
});
