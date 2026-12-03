import alias_0 from "./calorie-calculator";
import alias_1 from "./age-calculator";
import alias_2 from "./pace-calculator";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "calorie-calculator": alias_0,
  "age-calculator": alias_1,
  "pace-calculator": alias_2,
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


const impl: ToolImplementation = computed((o) => {
  const heightCm = num(o, "heightCm", 175);
  const weightKg = num(o, "weightKg", 70);
  const bmi = weightKg / (heightCm / 100) ** 2;
  const category = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese";
  return { heightCm, weightKg, bmi: round(bmi, 2), category, healthyWeightMin: round(18.5 * (heightCm / 100) ** 2, 2), healthyWeightMax: round(24.9 * (heightCm / 100) ** 2, 2) };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
