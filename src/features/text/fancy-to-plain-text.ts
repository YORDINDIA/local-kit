// Generated thin wrapper for implementation id "fancy-to-plain-text".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("fancy-to-plain-text", input, context);

export default impl;
