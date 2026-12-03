// Generated thin wrapper for implementation id "extract-mentions".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("extract-mentions", input, context);

export default impl;
