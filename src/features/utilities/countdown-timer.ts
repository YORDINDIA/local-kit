import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDate, diffCalendar } from "./helpers/dates";
const impl: ToolImplementation = computed((o) => {
  const target = parseDate(str(o, "date", ""));
  const now = new Date();
  const ms = target.getTime() - now.getTime();
  const parts = diffCalendar(now, target);
  return { target: target.toISOString(), now: now.toISOString(), milliseconds: round(ms, 0), seconds: round(ms / 1000, 3), minutes: round(ms / 60000, 4), hours: round(ms / 3600000, 5), days: parts.days, finished: ms <= 0, label: ms <= 0 ? "Target has passed" : `In ${parts.days} days` };
});
export default impl;
