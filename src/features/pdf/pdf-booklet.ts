import type { ToolImplementation } from "../../core/types";
import { mosaicPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => mosaicPages(input, ctx, "booklet");
export default impl;
