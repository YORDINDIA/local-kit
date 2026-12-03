import type { ToolImplementation } from "../../core/types";
import { asyncImpl, str } from "../utilities/helpers/core";
import { PRESETS, renderSocialImage } from "./helpers/image";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const preset = PRESETS["social-image-resizer"];
  if (!preset) throw new Error("Unknown social preset.");
  const rendered = await renderSocialImage({ preset, o: input.options ?? {}, file: input.files?.[0], ctx });
  const nameOut = str(input.options ?? {}, "filename", `social-image-resizer.png`);
  return {
    files: [{ name: nameOut, blob: rendered.blob }],
    preview: { kind: "image", data: URL.createObjectURL(rendered.blob), mime: "image/png", width: rendered.width, height: rendered.height, caption: preset.label },
    json: { platform: "social-image-resizer", width: rendered.width, height: rendered.height, safe: preset.safe ?? null, bytes: rendered.blob.size },
    notice: preset.hint,
  };
});
export default impl;
