import alias_0 from "./date-difference";
import alias_1 from "./world-clock";
import alias_2 from "./week-number";
import alias_3 from "./iso-8601-formatter";
import alias_4 from "./relative-time";
import alias_5 from "./countdown-timer";
import alias_6 from "./duration-calculator";
import alias_7 from "./working-days";
import alias_8 from "./add-days";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "date-difference": alias_0,
  "world-clock": alias_1,
  "week-number": alias_2,
  "iso-8601-formatter": alias_3,
  "relative-time": alias_4,
  "countdown-timer": alias_5,
  "duration-calculator": alias_6,
  "working-days": alias_7,
  "add-days": alias_8,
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
  const values = numbersFromText(text);
  const hours = num(o, "hours", values[0] ?? 1);
  const minutes = num(o, "minutes", values[1] ?? 30);
  const seconds = num(o, "seconds", values[2] ?? 0);
  const operation = String(o.operation ?? "add");
  const sign = operation === "subtract" ? -1 : 1;
  const totalSeconds = (hours * 3600 + minutes * 60 + seconds) * sign;
  const abs = Math.abs(totalSeconds);
  return { hours, minutes, seconds, operation, totalSeconds: round(totalSeconds, 3), totalMinutes: round(totalSeconds / 60, 6), formatted: `${sign < 0 ? "-" : ""}${String(Math.floor(abs / 3600)).padStart(2, "0")}:${String(Math.floor((abs % 3600) / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}` };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
