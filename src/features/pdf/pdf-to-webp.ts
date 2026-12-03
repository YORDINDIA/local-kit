import type { ToolImplementation } from "../../core/types";
import core from "./pdf-to-images";

// Alias: WebP output preset. Browsers without WebP encoding throw at canvas export.
const impl: ToolImplementation = (input, ctx) => core({
  ...input,
  options: { ...(input.options ?? {}), format: "webp" },
}, ctx);
export default impl;
