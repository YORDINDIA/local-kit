import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

const impl: ToolImplementation = computed((o) => {
  const principal = num(o, "principal", 1000);
  const rate = num(o, "rate", 5);
  const years = num(o, "years", 3);
  const interest = (principal * rate * years) / 100;
  return { principal, rate, years, interest: round(interest, 2), total: round(principal + interest, 2) };
});
export default impl;
