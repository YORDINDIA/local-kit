import type { ToolImplementation } from "../../core/types";
import { computed, num, round } from "./helpers/core";

function gcd(a: number, b: number): number {
  let x = Math.round(a);
  let y = Math.round(b);
  while (y) { const t = y; y = x % y; x = t; }
  return Math.abs(x) || 1;
}

const PRESETS: Record<string, [number, number]> = {
  "1:1": [1, 1], "4:3": [4, 3], "16:9": [16, 9], "9:16": [9, 16],
  "3:2": [3, 2], "2:3": [2, 3], "21:9": [21, 9], "4:5": [4, 5],
};

const impl: ToolImplementation = computed((o) => {
  const preset = String(o.preset ?? "16:9");
  const ratio = PRESETS[preset] ?? [num(o, "width", 16), num(o, "height", 9)];
  const divisor = gcd(ratio[0], ratio[1]);
  const simplified: [number, number] = [ratio[0] / divisor, ratio[1] / divisor];
  const targetWidth = num(o, "targetWidth", 1920);
  const targetHeight = num(o, "targetHeight", 0);
  const height = targetHeight > 0 ? targetHeight : round((targetWidth * simplified[1]) / simplified[0], 2);
  const width = targetHeight > 0 ? round((targetHeight * simplified[0]) / simplified[1], 2) : targetWidth;
  return {
    preset,
    ratio: `${simplified[0]}:${simplified[1]}`,
    decimal: round(simplified[0] / simplified[1], 8),
    targetWidth: width,
    targetHeight: height,
    megapixels: round((width * height) / 1e6, 3),
    fits: `${Math.round(width)}×${Math.round(height)}`,
  };
});

export default impl;
