import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Sharpen Image: sharpen
export default singleImage({
  name: "Sharpen Image",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "sharpen", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "sharpen",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
