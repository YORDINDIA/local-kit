import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, diffCalendar } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const birth = parseDate(str(o, "birthDate", ""));
  const now = new Date();
  if (birth > now) throw new Error("Birth date must be in the past.");
  const d = diffCalendar(birth, now);
  const next = new Date(birth);
  next.setFullYear(now.getFullYear());
  if (next < now) next.setFullYear(now.getFullYear() + 1);
  return { birthDate: birth.toISOString().slice(0, 10), years: d.years, months: d.months, days: d.days, totalDays: d.days, nextBirthday: next.toISOString().slice(0, 10), daysToBirthday: Math.ceil((next.getTime() - now.getTime()) / 86400000) };
});
export default impl;
