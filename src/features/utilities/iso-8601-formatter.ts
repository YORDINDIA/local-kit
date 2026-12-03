import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const value = str(o, "date", new Date().toISOString());
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date.");
  return { iso: date.toISOString(), dateOnly: date.toISOString().slice(0, 10), rfc2822: date.toUTCString(), unixSeconds: Math.floor(date.getTime() / 1000), unixMilliseconds: date.getTime(), locale: date.toLocaleString() };
});
export default impl;
