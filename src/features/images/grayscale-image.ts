import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Grayscale Image: grayscale
export default singleImage({
  name: "Grayscale Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "grayscale", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "grayscale",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
