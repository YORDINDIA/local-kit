import type { ToolImplementation } from "../../core/types";
import { transformPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => transformPages(input, ctx, "duplicate");
export default impl;
