import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";

import { parseDuration, formatDuration } from "./helpers/dates";
const impl: ToolImplementation = computed((o, text) => {
  const values = list(o, "durations").length ? list(o, "durations") : [text, str(o, "second", "")].filter(Boolean);
  if (!values.length) throw new Error("Enter durations such as 1h 30m.");
  const total = values.reduce((sum, value) => sum + parseDuration(value), 0);
  return { inputs: values, totalMilliseconds: round(total, 0), formatted: formatDuration(total, true), iso8601: `PT${total / 1000}S`, hours: round(total / 3600000, 6), minutes: round(total / 60000, 6) };
});
export default impl;
