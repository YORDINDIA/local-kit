// Generated thin wrapper for implementation id "fancy-text-generator".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("fancy-text-generator", input, context);

export default impl;
