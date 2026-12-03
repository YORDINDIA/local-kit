import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const incomeGoal = num(o, "incomeGoal", 80000);
  const costs = num(o, "costs", 6000);
  const taxPercent = num(o, "taxPercent", 25);
  const billableHours = Math.max(1, num(o, "billableHours", 1000));
  const billableDays = Math.max(1, num(o, "billableDays", 125));
  const required = (incomeGoal + costs) / (1 - Math.min(95, taxPercent) / 100);
  return { incomeGoal, costs, taxPercent, billableHours, billableDays, requiredRevenue: round(required, 2), hourlyRate: round(required / billableHours, 2), dayRate: round(required / billableDays, 2) };
});
export default impl;
