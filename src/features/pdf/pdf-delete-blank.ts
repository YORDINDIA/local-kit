import type { ToolImplementation } from "../../core/types";
import { selectPages } from "./helpers/operations";

// "Remove Pages by Range" uses the same range engine as Delete Pages.
const impl: ToolImplementation = async (input, ctx) => selectPages(input, ctx, "delete");
export default impl;
