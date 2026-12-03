// Number words, Roman numerals and arbitrary-base conversion. Pure functions.
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion", "sextillion", "septillion"];

function underThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));
  } else if (n > 0) {
    parts.push(ONES[n]);
  }
  return parts.join(" ");
}

export function numberToWords(value: number): string {
  if (!Number.isFinite(value)) throw new Error("Enter a finite number.");
  const negative = value < 0;
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "zero";
  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const words = groups.map((group, index) => (group ? `${underThousand(group)} ${SCALES[index]}`.trim() : "")).filter(Boolean).reverse().join(" ");
  const fraction = Math.abs(value) % 1;
  const decimal = fraction ? ` point ${String(fraction.toFixed(10)).replace(/0+$/u, "").slice(2).split("").map((d) => ONES[Number(d)]).join(" ")}` : "";
  return `${negative ? "negative " : ""}${words}${decimal}`;
}

export function amountInWords(value: number, currency = "USD"): string {
  const dollars = Math.floor(Math.abs(value));
  const cents = Math.round((Math.abs(value) - dollars) * 100);
  const major = `${numberToWords(dollars)} ${dollars === 1 ? currency : `${currency}s`}`;
  const minor = cents > 0 ? ` and ${numberToWords(cents)} cents` : " exactly";
  return `${value < 0 ? "Minus " : ""}${major}${minor}`;
}

const ROMAN: Array<[number, string]> = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error("Roman numerals are supported from 1 to 3999.");
  let out = "";
  let value = n;
  for (const [amount, symbol] of ROMAN) {
    while (value >= amount) { out += symbol; value -= amount; }
  }
  return out;
}

export function fromRoman(text: string): number {
  const clean = text.trim().toUpperCase();
  if (!clean) throw new Error("Enter a Roman numeral.");
  let total = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const current = ROMAN.find(([, s]) => s === clean[i])?.[0];
    if (current === undefined) throw new Error(`Invalid Roman character: ${clean[i]}`);
    const next = ROMAN.find(([, s]) => s === clean[i + 1])?.[0] ?? 0;
    total += current < next ? -current : current;
  }
  return total;
}

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function toBase(value: number, base: number): string {
  if (base < 2 || base > 36) throw new Error("Base must be between 2 and 36.");
  const negative = value < 0;
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "0";
  let out = "";
  while (n > 0) {
    out = DIGITS[n % base] + out;
    n = Math.floor(n / base);
  }
  return negative ? `-${out}` : out;
}

export function fromBase(text: string, base: number): number {
  if (base < 2 || base > 36) throw new Error("Base must be between 2 and 36.");
  const clean = text.trim().toUpperCase().replace(/^0[BODX]/u, "");
  if (!clean) throw new Error("Enter a number to convert.");
  let value = 0;
  for (const char of clean) {
    const digit = DIGITS.indexOf(char);
    if (digit < 0 || digit >= base) throw new Error(`Digit "${char}" is not valid in base ${base}.`);
    value = value * base + digit;
  }
  return value;
}
