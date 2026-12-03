import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";

import { toBase, fromBase } from "./helpers/words";
const impl: ToolImplementation = computed((o) => {
  const value = String(o.value ?? "255");
  const from = Math.round(num(o, "from", 10));
  const to = Math.round(num(o, "to", 2));
  const decimal = fromBase(value, from);
  return { value, from, to, decimal, result: toBase(decimal, to), binary: toBase(decimal, 2), octal: toBase(decimal, 8), hex: toBase(decimal, 16) };
});
export default impl;
