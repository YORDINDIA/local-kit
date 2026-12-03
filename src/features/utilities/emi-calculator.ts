import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { pmt } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const principal = num(o, "principal", 100000);
  const rate = num(o, "rate", 8);
  const years = num(o, "years", 5);
  const months = Math.max(1, Math.round(years * 12));
  const emi = pmt(principal, rate, months);
  return { principal, rate, years, emi: round(emi, 2), totalPaid: round(emi * months, 2), totalInterest: round(emi * months - principal, 2) };
});
export default impl;
