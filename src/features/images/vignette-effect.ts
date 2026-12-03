import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Vignette: vignette
export default singleImage({
  name: "Vignette",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "vignette", { amount: parseNumber(options.amount, 0.6, 0, 1) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "vignette",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
