import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { amortization, pmt } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const principal = num(o, "principal", 250000);
  const rate = num(o, "rate", 6.5);
  const years = num(o, "years", 30);
  const rows = amortization(principal, rate, years);
  const monthly = pmt(principal, rate, Math.round(years * 12));
  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0);
  return { "mortgageAmount": principal, rate, years, monthlyPayment: round(monthly, 2), totalInterest: round(totalInterest, 2), totalPaid: round(principal + totalInterest, 2), payments: rows.length, firstYear: rows.slice(0, 12).map((row) => ({ month: row.period, principal: round(row.principal, 2), interest: round(row.interest, 2), balance: round(row.balance, 2) })) };
});
export default impl;
