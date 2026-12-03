import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";

import { numberToWords } from "./helpers/words";
const impl: ToolImplementation = computed((o, text) => {
  const raw = String(o.value ?? text ?? "1234").replace(/,/gu, "");
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error("Enter a valid number.");
  return { value, words: numberToWords(value) };
});
export default impl;
