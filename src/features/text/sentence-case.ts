// Generated thin wrapper for implementation id "sentence-case".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("sentence-case", input, context);

export default impl;
