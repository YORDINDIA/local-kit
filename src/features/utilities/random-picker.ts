import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const entries = list(o, "entries").length ? list(o, "entries") : text.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
  if (!entries.length) throw new Error("Enter one entry per line.");
  const count = Math.max(1, Math.min(entries.length, Math.round(num(o, "count", 1))));
  const shuffled = [...entries];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { total: entries.length, picked: shuffled.slice(0, count), shuffled: bool(o, "shuffleAll") ? shuffled : undefined, seedless: true };
});
export default impl;
