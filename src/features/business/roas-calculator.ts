import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const revenue = num(o, "revenue", 5000); const spend = num(o, "spend", 1000);
  const roas = revenue / Math.max(1e-9, spend);
  return { revenue, spend, roas: round(roas, 4), roasPercent: round(roas * 100, 2), profit: round(revenue - spend, 2), breakEvenRoas: 1 };
});
export default impl;
