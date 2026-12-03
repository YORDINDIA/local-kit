import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const cost = num(o, "cost", 500); const clicks = num(o, "clicks", 250);
  return { cost, clicks, cpc: round(cost / Math.max(1e-9, clicks), 4), clicksPerDollar: round(clicks / Math.max(1e-9, cost), 6) };
});
export default impl;
