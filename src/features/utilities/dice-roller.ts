import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const sides = Math.max(2, Math.min(100, Math.round(num(o, "sides", 6))));
  const count = Math.max(1, Math.min(100, Math.round(num(o, "count", 1))));
  const mode = String(o.mode ?? "dice");
  if (mode === "coin") {
    const flips = Array.from({ length: count }, () => (crypto.getRandomValues(new Uint8Array(1))[0] & 1) ? "Heads" : "Tails");
    return { mode, count, flips, heads: flips.filter((f) => f === "Heads").length, tails: flips.filter((f) => f === "Tails").length };
  }
  const rolls = Array.from({ length: count }, () => 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % sides));
  return { mode: "dice", sides, count, rolls, sum: rolls.reduce((a, b) => a + b, 0), average: round(rolls.reduce((a, b) => a + b, 0) / count, 4) };
});
export default impl;
