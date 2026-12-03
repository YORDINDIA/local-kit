import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convert, volume } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 1);
  const from = String(o.from ?? "l");
  const to = String(o.to ?? "gallon");
  return { value, from, to, result: round(convert(value, from, to, volume), 10) };
});
export default impl;
