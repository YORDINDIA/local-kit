import type { ToolImplementation } from "../../core/types";
import { computed, num, str, round } from "../utilities/helpers/core";
const impl: ToolImplementation = computed((o) => {
  const cost = num(o, "cost", 100); const markup = num(o, "markup", 25);
  const price = cost * (1 + markup / 100);
  return { cost, markupPercent: markup, sellingPrice: round(price, 4), grossProfit: round(price - cost, 4), marginPercent: round(((price - cost) / Math.max(1e-9, price)) * 100, 4) };
});
export default impl;
