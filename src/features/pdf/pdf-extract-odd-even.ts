import type { ToolImplementation } from "../../core/types";
import { selectPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => selectPages(input, ctx, "odd-even");
export default impl;
