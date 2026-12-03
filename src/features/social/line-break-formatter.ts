import type { ToolImplementation } from "../../core/types";
import captionFormatter from "./caption-formatter";

const impl: ToolImplementation = (input, ctx) => captionFormatter({ ...input, options: { ...(input.options ?? {}), mode: "line-break-formatter" } }, ctx);
export default impl;
