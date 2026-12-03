import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const phi = (1 + Math.sqrt(5)) / 2;
  const total = num(o, "total", 1000);
  const mode = String(o.mode ?? "split");
  const large = total / phi;
  const small = total - large;
  const scales = Array.from({ length: 8 }, (_, i) => round(total / phi ** i, 2));
  return { phi: round(phi, 12), total, mode, large: round(large, 4), small: round(small, 4), ratio: round(large / Math.max(1e-9, small), 8), scale: scales };
});
export default impl;
