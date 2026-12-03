import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Black & White Threshold: threshold
export default singleImage({
  name: "Black & White Threshold",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "threshold", { threshold: parseNumber(options.threshold, 128, 0, 255) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "threshold",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
