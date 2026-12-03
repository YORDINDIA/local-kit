import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const rate = num(o, "rate", 8);
  const years = 72 / Math.max(0.0001, rate);
  const start = num(o, "start", 1000);
  return { rate, years: round(years, 4), doubled: round(start * 2, 2), exactYears: round(Math.log(2) / Math.log(1 + rate / 100), 4) };
});
export default impl;
