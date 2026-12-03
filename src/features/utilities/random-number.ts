import alias_0 from "./random-color";
import alias_1 from "./random-name";
import alias_2 from "./random-picker";
import alias_3 from "./dice-roller";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "random-color": alias_0,
  "random-name": alias_1,
  "random-picker": alias_2,
  "dice-roller": alias_3,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const min = num(o, "min", 1); const max = num(o, "max", 100);
  const count = Math.max(1, Math.min(1000, Math.round(num(o, "count", 1))));
  const unique = bool(o, "unique");
  const sorted = bool(o, "sorted");
  const values: number[] = [];
  const seen = new Set<number>();
  const span = max - min;
  while (values.length < count) {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    const value = min + (buffer[0] / 4294967296) * span;
    const rounded = bool(o, "integer", true) ? Math.round(value) : value;
    if (unique && seen.has(rounded) && seen.size <= Math.floor(span) + 1) continue;
    seen.add(rounded);
    values.push(rounded);
    if (!unique && seen.size > 1e6) break;
  }
  if (sorted) values.sort((a, b) => a - b);
  return { min, max, count, unique, sorted, values, entropyBits: round(count * Math.log2(Math.max(2, span)), 2) };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
