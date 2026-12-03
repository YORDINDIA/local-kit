import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const watts = num(o, "watts", 1000); const hours = num(o, "hours", 8);
  const rate = num(o, "ratePerKwh", 0.25);
  const kwhPerDay = (watts * hours) / 1000;
  return { watts, hours, ratePerKwh: rate, kwhPerDay: round(kwhPerDay, 4), costPerDay: round(kwhPerDay * rate, 2), costPerMonth: round(kwhPerDay * rate * 30, 2), costPerYear: round(kwhPerDay * rate * 365, 2) };
});
export default impl;
