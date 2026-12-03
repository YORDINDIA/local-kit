import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Gamma Correction: gamma
export default singleImage({
  name: "Gamma Correction",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "gamma", { gamma: parseNumber(options.gamma, 1.2, 0.1, 5) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "gamma",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
