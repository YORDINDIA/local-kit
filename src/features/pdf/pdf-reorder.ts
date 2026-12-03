import type { ToolImplementation } from "../../core/types";
import { reorderPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => reorderPages(input, ctx);
export default impl;
