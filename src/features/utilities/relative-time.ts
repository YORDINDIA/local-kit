import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, relativeTime } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const date = parseDate(str(o, "date", ""));
  const now = new Date();
  return { date: date.toISOString(), now: now.toISOString(), relative: relativeTime(date, now), days: round((date.getTime() - now.getTime()) / 86400000, 4) };
});
export default impl;
