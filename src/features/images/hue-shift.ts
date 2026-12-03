import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Hue Shift: hue
export default singleImage({
  name: "Hue Shift",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "hue", { hue: parseNumber(options.hue, 60, -360, 360) }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "hue",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
