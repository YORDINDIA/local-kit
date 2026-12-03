import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";

import { toRoman, fromRoman } from "./helpers/words";
const impl: ToolImplementation = computed((o) => {
  const direction = String(o.direction ?? "to");
  if (direction === "from") { const roman = String(o.value ?? "XIV"); return { direction, roman, decimal: fromRoman(roman) }; }
  const value = Math.round(num(o, "value", 2026));
  return { direction, value, roman: toRoman(value) };
});
export default impl;
