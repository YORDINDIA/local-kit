import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const cost = num(o, "cost", 60); const price = num(o, "price", 100);
  const profit = price - cost;
  return { cost, price, profit: round(profit, 4), marginPercent: round((profit / Math.max(1e-9, price)) * 100, 4), markupPercent: round((profit / Math.max(1e-9, cost)) * 100, 4), breakEvenPrice: round(cost, 4) };
});
export default impl;
