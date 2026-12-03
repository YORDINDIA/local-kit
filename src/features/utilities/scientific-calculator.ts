import alias_0 from "./prime-checker";
import alias_1 from "./gcd-lcm";
import alias_2 from "./factorial-calculator";
import alias_3 from "./exponent-calculator";
import alias_4 from "./logarithm-calculator";
import alias_5 from "./modulo-calculator";
import alias_6 from "./quadratic-solver";
import alias_7 from "./fraction-calculator";
import alias_8 from "./roman-numerals";
import alias_9 from "./number-to-words";
import alias_10 from "./amount-in-words";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "prime-checker": alias_0,
  "gcd-lcm": alias_1,
  "factorial-calculator": alias_2,
  "exponent-calculator": alias_3,
  "logarithm-calculator": alias_4,
  "modulo-calculator": alias_5,
  "quadratic-solver": alias_6,
  "fraction-calculator": alias_7,
  "roman-numerals": alias_8,
  "number-to-words": alias_9,
  "amount-in-words": alias_10,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { computed, num, round, numbersFromText, list } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const operation = String(o.operation ?? "sin");
  const x = num(o, "x", 45);
  const y = num(o, "y", 2);
  const degrees = Boolean(o.degrees ?? true);
  const radians = degrees ? (x * Math.PI) / 180 : x;
  const table: Record<string, number> = {
    sin: Math.sin(radians), cos: Math.cos(radians), tan: Math.tan(radians),
    asin: degrees ? (Math.asin(Math.max(-1, Math.min(1, x))) * 180) / Math.PI : Math.asin(Math.max(-1, Math.min(1, x))),
    acos: degrees ? (Math.acos(Math.max(-1, Math.min(1, x))) * 180) / Math.PI : Math.acos(Math.max(-1, Math.min(1, x))),
    atan: degrees ? (Math.atan(x) * 180) / Math.PI : Math.atan(x),
    sqrt: Math.sqrt(Math.max(0, x)), cbrt: Math.cbrt(x), ln: Math.log(x), log10: Math.log10(x), log2: Math.log2(x),
    exp: Math.exp(x), abs: Math.abs(x), floor: Math.floor(x), ceil: Math.ceil(x), round: Math.round(x),
    power: x ** y, reciprocal: 1 / x, sinh: Math.sinh(radians), cosh: Math.cosh(radians), tanh: Math.tanh(radians),
  };
  if (!(operation in table)) throw new Error(`Unknown operation: ${operation}`);
  let factorial: string | undefined;
  if (operation === "factorial") {
    const n = Math.floor(x);
    if (n > 170) throw new Error("Factorial is only exact up to 170 in floating point.");
    let product = 1;
    for (let i = 2; i <= n; i += 1) product *= i;
    factorial = product.toExponential(6);
  }
  return { operation, x, y, degrees, result: round(table[operation] ?? 0, 12), factorial: factorial ?? "" };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
