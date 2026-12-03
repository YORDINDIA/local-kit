// Generated thin wrapper for implementation id "text-cleaner".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("text-cleaner", input, context);

export default impl;
