import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


function gcd(a: number, b: number): number { let x = a; let y = b; while (y) { const t = y; y = x % y; x = t; } return x || 1; }
const impl: ToolImplementation = computed((o) => {
  const width = num(o, "width", 1920); const height = num(o, "height", 1080);
  const ppi = num(o, "ppi", 96);
  const divisor = gcd(width, height);
  const diagonalInches = Math.sqrt(width * width + height * height) / ppi;
  return { width, height, megapixels: round((width * height) / 1e6, 3), aspectRatio: `${width / divisor}:${height / divisor}`, diagonalInches: round(diagonalInches, 2), pixelsPerMegapixel: round((width * height) / 1e6, 4), fourK: width >= 3840 && height >= 2160, hd: width >= 1280 && height >= 720 };
});
export default impl;
