// Generated thin wrapper for implementation id "markdown-to-html".
import type { ToolImplementation } from "../../core/types";
import { runTextAlias } from "./helpers/shared";

const impl: ToolImplementation = (input, context) => runTextAlias("markdown-to-html", input, context);

export default impl;
