import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const minutes = num(o, "minutes", 5); const seconds = num(o, "seconds", 0);
  const durationMs = (minutes * 60 + seconds) * 1000;
  const start = new Date();
  return { minutes, seconds, durationMs, startedAt: start.toISOString(), endsAt: new Date(start.getTime() + durationMs).toISOString(), alarm: bool(o, "alarm", true) };
});
export default impl;
