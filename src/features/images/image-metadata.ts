import type { ToolImplementation, ToolResult } from "../../core/types";
import { inspectImage } from "./helpers/canvas";
import { readMetadata } from "./helpers/metadata";
import { getFiles } from "./helpers/tool-kit";

// Image Metadata: EXIF, camera, GPS and dimensions via exifr.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = getFiles(input, 1, 1)[0];
  const info = await inspectImage(file, file.name, ctx.signal);
  let metadata;
  try {
    metadata = await readMetadata(file);
  } catch (error) {
    metadata = { fields: [], raw: {} };
    ctx.onProgress?.(100, "No EXIF block found");
    return {
      text: [
        `File: ${info.name}`,
        `Type: ${info.type}`,
        `Dimensions: ${info.width}×${info.height}`,
        `Aspect ratio: ${info.aspect}`,
        `Megapixels: ${info.megapixels}`,
        `File size: ${info.size} bytes`,
        "",
        `EXIF: ${error instanceof Error ? error.message : String(error)}`,
      ].join("\n"),
      json: info,
      preview: { kind: "text", data: info },
      metadata: { width: info.width, height: info.height, exifFields: 0 },
    };
  }
  const lines = [
    `File: ${info.name}`,
    `Type: ${info.type}`,
    `Dimensions: ${info.width}×${info.height}`,
    `Aspect ratio: ${info.aspect}`,
    `Megapixels: ${info.megapixels}`,
    `File size: ${info.size} bytes`,
    "",
    "EXIF / IPTC / XMP:",
    ...(metadata.fields.length ? metadata.fields.map((field) => `${field.key}: ${field.value}`) : ["(no EXIF fields found)"]),
  ];
  return {
    text: lines.join("\n"),
    json: { ...info, exif: metadata.raw },
    preview: { kind: "text", data: lines.join("\n") },
    metadata: { width: info.width, height: info.height, exifFields: metadata.fields.length },
  };
};
export default impl;
