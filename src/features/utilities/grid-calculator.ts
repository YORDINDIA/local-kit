import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const base = num(o, "base", 8);
  const values = numbersFromText(text).length ? numbersFromText(text) : list(o, "values").map(Number).filter(Number.isFinite);
  const snapped = values.map((value) => ({ input: value, snapped: Math.round(value / base) * base, steps: Math.round(value / base) }));
  return { base, snapped, cssVariables: snapped.map((s) => `--space-${s.steps}: ${s.snapped}px;`).join("\n") };
});
export default impl;
