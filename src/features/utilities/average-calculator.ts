import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o, text) => {
  const values = numbersFromText(text).length ? numbersFromText(text) : list(o, "values").map(Number).filter(Number.isFinite);
  if (!values.length) throw new Error("Enter a list of numbers.");
  const sum = values.reduce((a, b) => a + b, 0);
  return { count: values.length, sum: round(sum, 8), mean: round(sum / values.length, 8), min: Math.min(...values), max: Math.max(...values) };
});
export default impl;
