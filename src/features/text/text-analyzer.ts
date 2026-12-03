// Generated thin wrapper for implementation id "text-analyzer".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("text-analyzer", input, context);

export default impl;
