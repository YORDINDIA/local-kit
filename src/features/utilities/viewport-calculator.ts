import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const viewportWidth = num(o, "width", 1440); const viewportHeight = num(o, "height", 900);
  const percent = num(o, "percent", 50);
  return { viewportWidth, viewportHeight, percent, vw: round((percent / 100) * viewportWidth, 2), vh: round((percent / 100) * viewportHeight, 2), vmin: round((percent / 100) * Math.min(viewportWidth, viewportHeight), 2), vmax: round((percent / 100) * Math.max(viewportWidth, viewportHeight), 2), css: `${percent}vw = ${round((percent / 100) * viewportWidth, 2)}px` };
});
export default impl;
