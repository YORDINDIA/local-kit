import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const fixedCosts = num(o, "fixedCosts", 10000); const price = num(o, "price", 50); const variableCost = num(o, "variableCost", 30);
  const contribution = price - variableCost;
  if (contribution <= 0) throw new Error("Price must exceed variable cost.");
  return { fixedCosts, price, variableCost, contribution: round(contribution, 4), breakEvenUnits: Math.ceil(fixedCosts / contribution), breakEvenRevenue: round((fixedCosts / contribution) * price, 2) };
});
export default impl;
