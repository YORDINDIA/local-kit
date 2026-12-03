// Generated thin wrapper for implementation id "mock-json".
import type { ToolImplementation } from "../../core/types";
import { runDataTool } from "../data/helpers/shared";

const impl: ToolImplementation = (input, context) => runDataTool("mock-json", input, context);

export default impl;
