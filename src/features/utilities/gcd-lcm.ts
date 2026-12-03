import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


function gcd(a: number, b: number): number { let x = Math.abs(Math.trunc(a)); let y = Math.abs(Math.trunc(b)); while (y) { const t = y; y = x % y; x = t; } return x; }
const impl: ToolImplementation = computed((o, text) => {
  const input = list(o, "numbers").map(Number).filter(Number.isFinite);
  const values = input.length ? input : numbersFromText(text);
  if (values.length < 2) throw new Error("Enter at least two integers.");
  const g = values.reduce((a, b) => gcd(a, b));
  const l = values.reduce((a, b) => Math.abs(a * b) / gcd(a, b), 1);
  return { numbers: values, gcd: g, lcm: Math.abs(l), coprime: g === 1 };
});
export default impl;
