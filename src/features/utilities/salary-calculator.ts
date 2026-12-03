import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

const impl: ToolImplementation = computed((o) => {
  const rate = num(o, "rate", 30);
  const period = String(o.period ?? "hourly");
  const hours = num(o, "hours", 40);
  const weeks = num(o, "weeks", 52);
  const annual = period === "hourly" ? rate * hours * weeks : period === "daily" ? rate * 260 : period === "monthly" ? rate * 12 : rate;
  return { rate, period, hoursPerWeek: hours, weeksPerYear: weeks, hourly: round(annual / (hours * weeks), 2), daily: round(annual / 260, 2), weekly: round(annual / 52, 2), monthly: round(annual / 12, 2), annual: round(annual, 2) };
});
export default impl;
