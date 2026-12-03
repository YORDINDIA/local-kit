import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Solarize: solarize
export default singleImage({
  name: "Solarize",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "solarize", { threshold: parseNumber(options.threshold, 128, 0, 255) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "solarize",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
