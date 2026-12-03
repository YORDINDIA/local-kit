import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


function gcd(a: number, b: number): number { let x = Math.abs(Math.trunc(a)); let y = Math.abs(Math.trunc(b)); while (y) { const t = y; y = x % y; x = t; } return x || 1; }
const impl: ToolImplementation = computed((o) => {
  const a = num(o, "a", 2); const b = num(o, "b", 3);
  const c = num(o, "c", 10); const d = num(o, "d", 0);
  const divisor = gcd(a, b) || 1;
  const x = a === 0 ? 0 : (c * b) / a;
  return { a, b, c, d, simplified: `${a / divisor}:${b / divisor}`, solveFor: d === 0 ? "x" : "d", x: round(x, 8), dValue: c === 0 ? 0 : round((b * d) / a, 8), proportionHolds: d !== 0 ? Math.abs(a * d - b * c) < 1e-9 : undefined };
});
export default impl;
