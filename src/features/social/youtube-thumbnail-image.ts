import type { ToolImplementation } from "../../core/types";
import { asyncImpl, str } from "../utilities/helpers/core";
import { PRESETS, renderSocialImage } from "./helpers/image";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const preset = PRESETS["youtube-thumbnail-image"];
  if (!preset) throw new Error("Unknown social preset.");
  const rendered = await renderSocialImage({ preset, o: input.options ?? {}, file: input.files?.[0], ctx });
  const nameOut = str(input.options ?? {}, "filename", `youtube-thumbnail-image.png`);
  return {
    files: [{ name: nameOut, blob: rendered.blob }],
    preview: { kind: "image", data: URL.createObjectURL(rendered.blob), mime: "image/png", width: rendered.width, height: rendered.height, caption: preset.label },
    json: { platform: "youtube-thumbnail-image", width: rendered.width, height: rendered.height, safe: preset.safe ?? null, bytes: rendered.blob.size },
    notice: preset.hint,
  };
});
export default impl;
