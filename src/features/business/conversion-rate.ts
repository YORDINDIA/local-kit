import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const conversions = num(o, "conversions", 50); const visitors = num(o, "visitors", 1000);
  return { conversions, visitors, conversionRate: round((conversions / Math.max(1e-9, visitors)) * 100, 4), visitorsPerConversion: round(visitors / Math.max(1e-9, conversions), 4) };
});
export default impl;
