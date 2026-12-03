import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convert, weight } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 1);
  const from = String(o.from ?? "kg");
  const to = String(o.to ?? "lb");
  return { value, from, to, result: round(convert(value, from, to, weight), 10) };
});
export default impl;
