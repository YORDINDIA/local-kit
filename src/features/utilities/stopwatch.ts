import alias_0 from "./timer";
import alias_1 from "./pomodoro-timer";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "timer": alias_0,
  "pomodoro": alias_1,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const laps = list(o, "laps").map(Number).filter(Number.isFinite).length ? list(o, "laps").map(Number).filter(Number.isFinite) : numbersFromText(text);
  const elapsedMs = num(o, "elapsedMs", laps[laps.length - 1] ?? 0);
  const intervals = laps.map((lap, index) => lap - (laps[index - 1] ?? 0));
  return { elapsedMs, laps: laps.length, lapTimes: laps, intervals, fastest: intervals.length ? Math.min(...intervals) : undefined, slowest: intervals.length ? Math.max(...intervals) : undefined };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
