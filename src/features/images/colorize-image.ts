import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Colorize Image: colorize
export default singleImage({
  name: "Colorize Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "colorize", { color: String(options.color ?? "#3366cc"), amount: parseNumber(options.amount, 0.7, 0, 1) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "colorize",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
