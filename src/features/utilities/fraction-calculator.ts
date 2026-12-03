import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


function gcd(a: number, b: number): number { let x = Math.abs(a); let y = Math.abs(b); while (y) { const t = y; y = x % y; x = t; } return x || 1; }
function parse(value: string): [number, number] {
  const parts = value.trim().split("/");
  const numerator = Number(parts[0]);
  const denominator = parts.length > 1 ? Number(parts[1]) : 1;
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) throw new Error(`Invalid fraction: ${value}`);
  return [numerator, denominator];
}
const impl: ToolImplementation = computed((o) => {
  const [aNum, aDen] = parse(String(o.first ?? "1/2"));
  const [bNum, bDen] = parse(String(o.second ?? "1/3"));
  const operation = String(o.operation ?? "add");
  let numerator = 0; let denominator = 1;
  if (operation === "add") { numerator = aNum * bDen + bNum * aDen; denominator = aDen * bDen; }
  else if (operation === "subtract") { numerator = aNum * bDen - bNum * aDen; denominator = aDen * bDen; }
  else if (operation === "multiply") { numerator = aNum * bNum; denominator = aDen * bDen; }
  else if (operation === "divide") { numerator = aNum * bDen; denominator = aDen * bNum; }
  else throw new Error("Use add, subtract, multiply or divide.");
  if (denominator === 0) throw new Error("Division by zero.");
  const divisor = gcd(numerator, denominator);
  return { first: `${aNum}/${aDen}`, second: `${bNum}/${bDen}`, operation, result: `${numerator / divisor}/${denominator / divisor}`, decimal: round(numerator / denominator, 10), mixed: Math.floor(numerator / denominator) ? `${Math.floor(numerator / denominator)} ${Math.abs(numerator % divisor) / divisor}/${Math.abs(denominator / divisor)}` : "" };
});
export default impl;
