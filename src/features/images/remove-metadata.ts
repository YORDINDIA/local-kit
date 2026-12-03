import type { ToolImplementation, ToolResult } from "../../core/types";
import { report } from "./helpers/canvas";
import { stripMetadata } from "./helpers/metadata";
import { baseName, getFiles } from "./helpers/tool-kit";

// Remove Metadata: lossless APP/chunk removal for JPEG and PNG.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = getFiles(input, 1, 1);
  const file = files[0];
  report(ctx, 30, "Reading file structure");
  const stripped = await stripMetadata(file, file.name);
  report(ctx, 100, "Metadata removed");
  return {
    files: [{ name: `${baseName(file.name)}-clean.${file.name.toLowerCase().endsWith(".png") ? "png" : "jpg"}`, blob: stripped.blob }],
    preview: { kind: "image", data: stripped.blob, mime: stripped.blob.type },
    metadata: { originalBytes: file.size, strippedBytes: stripped.blob.size, method: stripped.method },
    notice: "Pixels are unchanged. No re-encoding was performed.",
  };
};
export default impl;
