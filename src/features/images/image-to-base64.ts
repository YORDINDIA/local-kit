import type { ToolImplementation, ToolResult } from "../../core/types";
import { blobToDataUrl } from "./helpers/canvas";
import { getFiles } from "./helpers/tool-kit";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  ctx.onProgress?.(40, "Encoding base64");
  const uri = await blobToDataUrl(file);
  const css = `background-image: url("${uri}");`;
  const html = `<img src="${uri}" alt="Embedded image">`;
  ctx.onProgress?.(100, "Done");
  return {
    text: options.css === true ? css : uri,
    html: options.html === true ? html : undefined,
    preview: { kind: "text", data: uri.slice(0, 400) + (uri.length > 400 ? "…" : "") },
    metadata: { bytes: file.size, dataUriBytes: uri.length, mime: file.type },
  };
};
export default impl;
