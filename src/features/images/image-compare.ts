import type { ToolImplementation } from "../../core/types";
import { checkCancelled, get2d, makeCanvas, parseNumber } from "./helpers/canvas";
import { encodeCanvas, multiImage } from "./helpers/tool-kit";

// Side-by-side and difference views for two images.
const impl: ToolImplementation = multiImage({
  name: "Image Compare",
  min: 2,
  max: 2,
  async work(images, options, _input, ctx, signal) {
    const [a, b] = images;
    const mode = String(options.mode ?? "difference");
    const width = Math.max(a.canvas.width, b.canvas.width);
    const height = Math.max(a.canvas.height, b.canvas.height);
    const canvas = makeCanvas(mode === "slider" ? width * 2 : width, height);
    const ctx2d = get2d(canvas);
    ctx2d.fillStyle = "#ffffff";
    ctx2d.fillRect(0, 0, canvas.width, canvas.height);
    ctx2d.drawImage(a.canvas, 0, 0);
    if (mode === "slider") {
      ctx2d.drawImage(b.canvas, width, 0);
      ctx2d.fillStyle = "#111827";
      ctx2d.fillRect(width - 2, 0, 4, height);
    } else {
      ctx2d.drawImage(b.canvas, 0, 0);
      // Compute the real per-pixel difference from the two source canvases.
      const first = get2d(a.canvas, true).getImageData(0, 0, a.canvas.width, a.canvas.height);
      const second = get2d(b.canvas, true).getImageData(0, 0, b.canvas.width, b.canvas.height);
      const result = ctx2d.getImageData(0, 0, width, height);
      const gain = parseNumber(options.gain, 3, 1, 10);
      for (let y = 0; y < height; y++) {
        if ((y & 127) === 0) checkCancelled(signal);
        for (let x = 0; x < width; x++) {
          const target = (y * width + x) * 4;
          const ax = Math.min(x, a.canvas.width - 1), ay = Math.min(y, a.canvas.height - 1);
          const bx = Math.min(x, b.canvas.width - 1), by = Math.min(y, b.canvas.height - 1);
          const ai = (ay * a.canvas.width + ax) * 4, bi = (by * b.canvas.width + bx) * 4;
          const diff = (Math.abs(first.data[ai] - second.data[bi]) + Math.abs(first.data[ai + 1] - second.data[bi + 1]) + Math.abs(first.data[ai + 2] - second.data[bi + 2])) / 3;
          const value = Math.min(255, diff * gain);
          result.data[target] = value; result.data[target + 1] = value; result.data[target + 2] = value;
        }
      }
      ctx2d.putImageData(result, 0, 0);
    }
    const file = await encodeCanvas(canvas, "image-compare", "png", 1, signal);
    return {
      files: [file],
      preview: { kind: "image", data: file.blob, mime: file.blob.type, caption: `Image compare (${mode})` },
      metadata: { mode, width: canvas.width, height: canvas.height },
    };
  },
});
export default impl;
