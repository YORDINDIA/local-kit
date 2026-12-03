import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Photo to Pencil Sketch: sketch
export default singleImage({
  name: "Photo to Pencil Sketch",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "sketch", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "sketch",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
