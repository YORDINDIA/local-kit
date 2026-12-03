import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convertTemperature } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 0);
  const from = String(o.from ?? "c");
  const to = String(o.to ?? "f");
  return { value, from, to, result: round(convertTemperature(value, from, to), 10) };
});
export default impl;
