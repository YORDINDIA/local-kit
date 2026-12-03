import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Invert Colors: invert
export default singleImage({
  name: "Invert Colors",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "invert", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "invert",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
