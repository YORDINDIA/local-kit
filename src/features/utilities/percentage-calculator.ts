import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const mode = String(o.mode ?? "percentOf");
  const a = num(o, "a", 0);
  const b = num(o, "b", 0);
  if (mode === "whatPercent") return { mode, result: b === 0 ? 0 : round((a / b) * 100, 6), unit: "%" };
  if (mode === "change") return { mode, result: a === 0 ? 0 : round(((b - a) / a) * 100, 6), unit: "%" };
  if (mode === "difference") return { mode, result: round(b - a, 6) };
  if (mode === "percentOfTotal") return { mode, result: b === 0 ? 0 : round((a / b) * 100, 6), unit: "%" };
  return { mode: "percentOf", result: round((a * b) / 100, 6), of: a, percent: b };
});
export default impl;
