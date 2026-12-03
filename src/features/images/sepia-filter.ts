import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Sepia Filter: sepia
export default singleImage({
  name: "Sepia Filter",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "sepia", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "sepia",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
