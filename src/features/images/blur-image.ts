import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Blur Image: blur
export default singleImage({
  name: "Blur Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "blur", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "blur",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
