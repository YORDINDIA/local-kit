import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { convert, bytes } from "./helpers/units";
const impl: ToolImplementation = computed((o) => {
  const value = num(o, "value", 1);
  const from = String(o.from ?? "MB");
  const to = String(o.to ?? "MiB");
  return { value, from, to, result: round(convert(value, from, to, bytes), 10) };
});
export default impl;
