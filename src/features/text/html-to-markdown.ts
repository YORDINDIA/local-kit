// Generated thin wrapper for implementation id "html-to-markdown".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("html-to-markdown", input, context);

export default impl;
