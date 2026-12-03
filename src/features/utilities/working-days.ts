import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, workingDays, diffCalendar } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const from = parseDate(str(o, "from", ""));
  const to = parseDate(str(o, "to", ""));
  const holidays = list(o, "holidays");
  const business = workingDays(from, to, holidays);
  const calendar = diffCalendar(from, to).days;
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), businessDays: business, calendarDays: calendar, weekendDays: Math.abs(calendar) - business, holidaysApplied: holidays.length };
});
export default impl;
