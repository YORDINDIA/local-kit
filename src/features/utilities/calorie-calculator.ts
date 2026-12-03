import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const weight = num(o, "weightKg", 70); const height = num(o, "heightCm", 175);
  const age = num(o, "age", 30); const sex = String(o.sex ?? "male");
  const activity = num(o, "activity", 1.55);
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === "female" ? -161 : 5);
  const tdee = bmr * activity;
  const goal = String(o.goal ?? "maintain");
  const adjustment = goal === "lose" ? -500 : goal === "gain" ? 500 : 0;
  return { weightKg: weight, heightCm: height, age, sex, activity, bmr: round(bmr, 1), tdee: round(tdee, 1), goal, targetCalories: round(tdee + adjustment, 1) };
});
export default impl;
