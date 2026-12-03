import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Emboss Effect: emboss
export default singleImage({
  name: "Emboss Effect",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "emboss", {}, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "emboss",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
