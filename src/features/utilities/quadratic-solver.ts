import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const a = num(o, "a", 1);
  const b = num(o, "b", -3);
  const c = num(o, "c", 2);
  if (a === 0) throw new Error("Coefficient a must not be zero.");
  const discriminant = b * b - 4 * a * c;
  if (discriminant >= 0) {
    const root1 = (-b + Math.sqrt(discriminant)) / (2 * a);
    const root2 = (-b - Math.sqrt(discriminant)) / (2 * a);
    return { a, b, c, discriminant: round(discriminant, 8), type: discriminant === 0 ? "repeated real root" : "two real roots", roots: [round(root1, 8), round(root2, 8)], vertex: { x: round(-b / (2 * a), 8), y: round(c - (b * b) / (4 * a), 8) } };
  }
  const real = -b / (2 * a);
  const imaginary = Math.sqrt(-discriminant) / (2 * a);
  return { a, b, c, discriminant: round(discriminant, 8), type: "complex conjugates", roots: [`${round(real, 8)} + ${round(imaginary, 8)}i`, `${round(real, 8)} - ${round(imaginary, 8)}i`], vertex: { x: round(real, 8), y: round(c - (b * b) / (4 * a), 8) } };
});
export default impl;
