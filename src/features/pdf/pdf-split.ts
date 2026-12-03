// Canonical impl for Split PDF and all page-level aliases.
// Preset `mode` selects the operation; options are merged by the runner.

import type { ToolImplementation } from "../../core/types";
import { parseOptions, stringOpt } from "./helpers/pdf";
import { reorderPages, resizePages, selectPages, splitPdf, transformPages } from "./helpers/operations";

const impl: ToolImplementation = async (input, ctx) => {
  const mode = stringOpt(parseOptions(input), "mode", "split");
  switch (mode) {
    case "extract": return selectPages(input, ctx, "extract");
    case "delete-pages":
    case "delete-blank": return selectPages(input, ctx, "delete");
    case "extract-odd-even": return selectPages(input, ctx, "odd-even");
    case "reorder": return reorderPages(input, ctx);
    case "rotate": return transformPages(input, ctx, "rotate");
    case "duplicate": return transformPages(input, ctx, "duplicate");
    case "reverse": return transformPages(input, ctx, "reverse");
    case "crop": return resizePages(input, ctx, "crop");
    case "resize": return resizePages(input, ctx, "resize");
    case "margins": return resizePages(input, ctx, "margins");
    case "split":
    default: return splitPdf(input, ctx);
  }
};
export default impl;
