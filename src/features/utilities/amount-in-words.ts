import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";

import { amountInWords } from "./helpers/words";
const impl: ToolImplementation = computed((o) => {
  const amount = num(o, "amount", 1250.5);
  const currency = String(o.currency ?? "USD");
  return { amount, currency, words: amountInWords(amount, currency) };
});
export default impl;
