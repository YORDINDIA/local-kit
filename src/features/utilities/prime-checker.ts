import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
}
const impl: ToolImplementation = computed((o) => {
  const n = Math.floor(num(o, "number", 97));
  if (n < 0 || !Number.isFinite(n)) throw new Error("Enter a non-negative integer.");
  let remainder = n;
  const factors: number[] = [];
  for (let p = 2; p <= remainder; p += 1) while (remainder % p === 0) { factors.push(p); remainder /= p; }
  let next = n + 1;
  while (!isPrime(next)) next += 1;
  let previous = n - 1;
  while (previous > 1 && !isPrime(previous)) previous -= 1;
  return { number: n, isPrime: isPrime(n), factorization: factors.length ? factors.join(" × ") : "—", distinctFactors: [...new Set(factors)], nextPrime: next, previousPrime: Math.max(2, previous) };
});
export default impl;
