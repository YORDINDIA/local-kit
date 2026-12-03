// Canonical impl for Merge PDF and imposition aliases.

import type { ToolImplementation } from "../../core/types";
import { parseOptions, stringOpt } from "./helpers/pdf";
import { mergePdfs, mosaicPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => {
  const mode = stringOpt(parseOptions(input), "mode", "merge");
  switch (mode) {
    case "n-up": return mosaicPages(input, ctx, "n-up");
    case "booklet": return mosaicPages(input, ctx, "booklet");
    case "interleave": return mosaicPages(input, ctx, "interleave");
    case "merge":
    default: return mergePdfs(input, ctx);
  }
};
export default impl;
