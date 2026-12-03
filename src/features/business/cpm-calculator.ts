import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const cost = num(o, "cost", 500); const impressions = num(o, "impressions", 100000);
  return { cost, impressions, cpm: round((cost / Math.max(1e-9, impressions)) * 1000, 4), costPerImpression: round(cost / Math.max(1e-9, impressions), 6) };
});
export default impl;
