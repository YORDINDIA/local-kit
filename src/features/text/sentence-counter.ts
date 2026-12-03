// Generated thin wrapper for implementation id "sentence-counter".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("sentence-counter", input, context);

export default impl;
