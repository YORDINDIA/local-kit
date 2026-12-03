import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Pixelate Image: pixelate
export default singleImage({
  name: "Pixelate Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "pixelate", { size: parseNumber(options.size, 10, 2, 128) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "pixelate",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
