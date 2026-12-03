import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const base = num(o, "base", 2);
  const exponent = num(o, "exponent", 8);
  const root = num(o, "root", 2);
  if (root === 0) throw new Error("Root degree must not be zero.");
  return { base, exponent, power: round(base ** exponent, 12), rootDegree: root, nthRoot: base < 0 && Math.round(root) % 2 === 0 ? NaN : round(Math.abs(base) ** (1 / root) * Math.sign(base), 12), reciprocal: round(1 / Math.max(1e-12, base ** exponent), 12) };
});
export default impl;
