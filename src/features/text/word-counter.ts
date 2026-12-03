// Generated thin wrapper for implementation id "word-counter".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("word-counter", input, context);

export default impl;
