import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const width = num(o, "width", 3000);
  const height = num(o, "height", 2000);
  const dpi = num(o, "dpi", 300);
  return { width, height, dpi, printWidthInches: round(width / dpi, 4), printHeightInches: round(height / dpi, 4), printWidthMm: round((width / dpi) * 25.4, 2), printHeightMm: round((height / dpi) * 25.4, 2), megapixels: round((width * height) / 1e6, 3) };
});
export default impl;
