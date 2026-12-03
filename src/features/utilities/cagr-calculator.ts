import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { cagr } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const begin = num(o, "begin", 1000);
  const end = num(o, "end", 2000);
  const years = num(o, "years", 10);
  return { begin, end, years, cagrPercent: round(cagr(begin, end, years), 6), multiple: round(end / Math.max(1e-9, begin), 6) };
});
export default impl;
