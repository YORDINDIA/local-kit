import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, diffCalendar, workingDays } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const from = parseDate(str(o, "from", ""));
  const to = parseDate(str(o, "to", ""));
  const difference = diffCalendar(from, to);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), days: difference.days, weeks: difference.weeks, months: difference.months, years: difference.years, weekdays: workingDays(from, to), totalHours: round((to.getTime() - from.getTime()) / 3600000, 4) };
});
export default impl;
