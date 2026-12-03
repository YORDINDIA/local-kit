import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";
import { parseNumber } from "./helpers/canvas";

// Duotone Effect: duotone
export default singleImage({
  name: "Duotone Effect",
  async work(canvas, options, _input, ctx, signal) {
    await applyEffect(canvas, "duotone", { shadow: String(options.shadow ?? "#101426"), highlight: String(options.highlight ?? "#ffd27f") }, signal, ctx);
  },
  metadata: (_canvas, options) => ({
    effect: "duotone",
    ...(options.type ? { type: String(options.type) } : {}),
  }),
});
