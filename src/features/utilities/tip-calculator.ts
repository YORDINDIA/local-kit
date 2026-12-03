import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

import { tip } from "./helpers/finance";
const impl: ToolImplementation = computed((o) => {
  const bill = num(o, "bill", 100);
  const percent = num(o, "percent", 15);
  const people = Math.max(1, Math.round(num(o, "people", 2)));
  const result = tip(bill, percent, people);
  return { bill, percent, people, tip: round(result.tip, 2), total: round(result.total, 2), perPerson: round(result.perPerson, 2) };
});
export default impl;
