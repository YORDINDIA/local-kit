import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const dividend = num(o, "dividend", 17);
  const divisor = num(o, "divisor", 5);
  if (divisor === 0) throw new Error("Divisor must not be zero.");
  const remainder = dividend % divisor;
  return { dividend, divisor, quotient: Math.trunc(dividend / divisor), remainder: round(remainder, 10), euclideanModulo: round(((remainder % divisor) + divisor) % divisor, 10), note: "JS remainder keeps the dividend sign; Euclidean modulo is always non-negative." };
});
export default impl;
