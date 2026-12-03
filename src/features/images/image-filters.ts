import { singleImage } from "./helpers/tool-kit";
import { applyEffect } from "./helpers/effects";

const LOOKS = ["noir", "warm", "matte", "cool", "vintage", "faded"] as const;

// Image Filters: one-click film looks.
export default singleImage({
  name: "Image Filters",
  async work(canvas, options, _input, ctx, signal) {
    const requested = String(options.look ?? options.filter ?? "noir");
    const look = LOOKS.includes(requested as (typeof LOOKS)[number]) ? requested : "noir";
    await applyEffect(canvas, look, { amount: Number(options.amount) || 1 }, signal, ctx);
  },
  metadata: () => ({ looks: LOOKS.join(", ") }),
});
