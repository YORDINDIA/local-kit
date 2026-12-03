import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const sales = num(o, "sales", 100000); const rate = num(o, "rate", 5); const tier = num(o, "tierRate", 0); const threshold = num(o, "threshold", 0);
  const base = sales * (rate / 100);
  const bonus = threshold > 0 && sales > threshold ? (sales - threshold) * (tier / 100) : 0;
  return { sales, rate, tierRate: tier, threshold, baseCommission: round(base, 2), bonus: round(bonus, 2), totalCommission: round(base + bonus, 2), effectiveRate: round(((base + bonus) / Math.max(1e-9, sales)) * 100, 4) };
});
export default impl;
