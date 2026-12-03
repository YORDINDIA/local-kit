import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, isoWeek, dayOfYear } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const date = parseDate(str(o, "date", ""));
  const info = isoWeek(date);
  return { date: date.toISOString().slice(0, 10), isoWeek: info.week, isoYear: info.year, isoDate: info.isoDate, dayOfYear: dayOfYear(date), weekday: date.toLocaleDateString("en", { weekday: "long" }), quarter: Math.floor(date.getMonth() / 3) + 1 };
});
export default impl;
