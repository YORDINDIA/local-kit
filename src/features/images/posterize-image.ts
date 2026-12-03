import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Posterize Image: posterize
export default singleImage({
  name: "Posterize Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "posterize", { levels: parseNumber(options.levels, 4, 2, 32) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "posterize",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
