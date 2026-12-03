import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a)); let y = Math.abs(Math.round(b));
  while (y) { const t = y; y = x % y; x = t; }
  return x || 1;
}
const impl: ToolImplementation = computed((o) => {
  const a = num(o, "a", 4);
  const b = num(o, "b", 6);
  const divisor = gcd(a, b);
  const simplified = [a / divisor, b / divisor];
  const solve = String(o.solve ?? "x");
  const c = num(o, "c", 0);
  const d = num(o, "d", 0);
  const x = simplified[0] === 0 ? 0 : (c / simplified[0]) * simplified[1];
  return { a, b, simplified: simplified.join(":"), divisor, solve, c, d, x: round(x, 6), note: d ? `Check: ${c}:${d} = ${a}:${b} when x=${round(x, 6)}` : "" };
});
export default impl;
