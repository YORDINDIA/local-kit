import type { ToolImplementation } from "../../core/types";
import core from "./pdf-to-images";

// Alias: lossless PNG output preset.
const impl: ToolImplementation = (input, ctx) => core({
  ...input,
  options: { ...(input.options ?? {}), format: "png" },
}, ctx);
export default impl;
