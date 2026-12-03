import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Film Grain: grain
export default singleImage({
  name: "Film Grain",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "grain", { amount: parseNumber(options.amount, 18, 0, 100), monochrome: options.monochrome !== false }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "grain",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
