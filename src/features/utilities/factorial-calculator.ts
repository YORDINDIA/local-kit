import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const n = Math.floor(num(o, "number", 20));
  if (n < 0 || n > 10000) throw new Error("Enter an integer from 0 to 10000.");
  let product = 1n;
  for (let i = 2n; i <= BigInt(n); i += 1n) product *= i;
  const digits = product.toString().length;
  const truncated = product.toString().slice(0, 80);
  return { number: n, digits, factorial: digits <= 80 ? truncated : `${truncated}… (${digits} digits)`, exact: product.toString() };
});
export default impl;
