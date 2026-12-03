import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { sip } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const monthly = num(o, "monthly", 500);
  const rate = num(o, "rate", 12);
  const years = num(o, "years", 10);
  const future = sip(monthly, rate, years);
  const invested = monthly * years * 12;
  return { monthly, rate, years, invested: round(invested, 2), futureValue: round(future, 2), wealthGained: round(future - invested, 2) };
});
export default impl;
