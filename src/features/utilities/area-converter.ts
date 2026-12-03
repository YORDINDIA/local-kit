import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convert, area } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 1);
  const from = String(o.from ?? "m²");
  const to = String(o.to ?? "ft²");
  return { value, from, to, result: round(convert(value, from, to, area), 10) };
});
export default impl;
