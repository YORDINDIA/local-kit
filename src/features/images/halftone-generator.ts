import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Halftone Generator: halftone
export default singleImage({
  name: "Halftone Generator",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "halftone", { size: parseNumber(options.size, 8, 2, 64), angle: parseNumber(options.angle, 15, 0, 360) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "halftone",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
