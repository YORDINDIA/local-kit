import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const before = num(o, "before", 0);
  const after = num(o, "after", 0);
  const change = after - before;
  const percent = before === 0 ? 0 : (change / Math.abs(before)) * 100;
  return { before, after, change: round(change, 6), percentChange: round(percent, 6), direction: change > 0 ? "increase" : change < 0 ? "decrease" : "unchanged" };
});
export default impl;
