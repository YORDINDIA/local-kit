import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const amount = num(o, "amount", 100);
  const rate = num(o, "rate", 3);
  const years = num(o, "years", 10);
  const future = amount * (1 + rate / 100) ** years;
  const purchasingPower = amount / (1 + rate / 100) ** years;
  return { amount, rate, years, futureCost: round(future, 2), purchasingPower: round(purchasingPower, 2), priceLevelMultiple: round((1 + rate / 100) ** years, 6) };
});
export default impl;
