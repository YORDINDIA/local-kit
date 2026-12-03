import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { roi } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const cost = num(o, "cost", 1000);
  const gain = num(o, "gain", 1500);
  const years = num(o, "years", 1);
  const result = roi(gain, cost, years);
  return { cost, gain, years, profit: round(gain - cost, 2), roiPercent: round(result.roiPercent, 4), annualizedPercent: round(result.annualized, 4) };
});
export default impl;
