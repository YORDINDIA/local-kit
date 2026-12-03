import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const goal = num(o, "goal", 10000);
  const current = num(o, "current", 1000);
  const monthly = num(o, "monthly", 500);
  const rate = num(o, "rate", 5);
  const r = rate / 100 / 12;
  let value = current;
  let months = 0;
  while (value < goal && months < 1200) { value = value * (1 + r) + monthly; months += 1; }
  const years = months / 12;
  return { goal, current, monthly, rate, months, years: round(years, 2), reached: value >= goal, projected: round(value, 2) };
});
export default impl;
