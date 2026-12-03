import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convert, speed } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 1);
  const from = String(o.from ?? "km/h");
  const to = String(o.to ?? "mph");
  return { value, from, to, result: round(convert(value, from, to, speed), 10) };
});
export default impl;
