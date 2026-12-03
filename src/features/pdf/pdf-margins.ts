import type { ToolImplementation } from "../../core/types";
import { resizePages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => resizePages(input, ctx, "margins");
export default impl;
