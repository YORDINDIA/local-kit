import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { discount } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const price = num(o, "price", 100);
  const percent = num(o, "percent", 20);
  const first = discount(price, percent);
  const second = discount(first.salePrice, num(o, "second", 0));
  return { price, percent, savings: round(first.savings, 2), salePrice: round(first.salePrice, 2), stackedSalePrice: round(second.salePrice, 2), effectiveDiscountPercent: round(((price - second.salePrice) / Math.max(1e-9, price)) * 100, 4) };
});
export default impl;
