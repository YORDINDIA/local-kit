import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, addDays } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const date = parseDate(str(o, "date", ""));
  const days = Math.round(num(o, "days", 7));
  const result = addDays(date, days);
  return { date: date.toISOString().slice(0, 10), days, result: result.toISOString().slice(0, 10), weekday: result.toLocaleDateString("en", { weekday: "long" }), weeks: round(days / 7, 4) };
});
export default impl;
