import type { ToolImplementation } from "../../core/types";
import core from "./pdf-to-images";

// Alias: JPEG output preset.
const impl: ToolImplementation = (input, ctx) => core({
  ...input,
  options: { ...(input.options ?? {}), format: "jpeg" },
}, ctx);
export default impl;
