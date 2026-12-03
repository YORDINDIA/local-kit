import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const customers = num(o, "customers", 1000); const arpu = num(o, "arpu", 25); const growth = num(o, "growth", 5); const months = num(o, "months", 12);
  const now = customers * arpu;
  const projected = Array.from({ length: months }, (_, i) => round(now * (1 + growth / 100) ** (i + 1), 2));
  return { customers, arpu, growthPercent: growth, months, revenueNow: round(now, 2), projectedRevenue: round(projected[projected.length - 1] ?? now, 2), monthly: projected };
});
export default impl;
