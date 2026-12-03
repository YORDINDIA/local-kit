import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const clicks = num(o, "clicks", 250); const impressions = num(o, "impressions", 10000);
  return { clicks, impressions, ctr: round((clicks / Math.max(1e-9, impressions)) * 100, 4), impressionsPerClick: round(impressions / Math.max(1e-9, clicks), 4) };
});
export default impl;
