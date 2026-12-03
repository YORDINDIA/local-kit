import type { ToolImplementation, ToolResult } from "../../core/types";
import { inspectImage } from "./helpers/canvas";
import { getFiles } from "./helpers/tool-kit";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = getFiles(input, 1, 1)[0];
  const info = await inspectImage(file, file.name, ctx.signal);
  return {
    text: [
      `${info.name}`,
      `Width: ${info.width} px`,
      `Height: ${info.height} px`,
      `Aspect ratio: ${info.aspect}`,
      `Megapixels: ${info.megapixels}`,
      `File size: ${info.size} bytes`,
      `MIME type: ${info.type}`,
    ].join("\n"),
    json: info,
    preview: { kind: "text", data: info },
    metadata: { width: info.width, height: info.height, megapixels: info.megapixels, aspect: info.aspect },
  };
};
export default impl;
