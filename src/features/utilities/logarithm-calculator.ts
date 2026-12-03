import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 100);
  const base = num(o, "base", 10);
  if (value <= 0) throw new Error("Logarithm needs a positive value.");
  if (base <= 0 || base === 1) throw new Error("Log base must be positive and not 1.");
  return { value, base, log: round(Math.log(value) / Math.log(base), 10), ln: round(Math.log(value), 10), log2: round(Math.log2(value), 10), log10: round(Math.log10(value), 10) };
});
export default impl;
