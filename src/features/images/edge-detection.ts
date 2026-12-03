import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Edge Detection: edges
export default singleImage({
  name: "Edge Detection",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "edges", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "edges",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
