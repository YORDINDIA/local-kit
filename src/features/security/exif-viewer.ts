// EXIF inspection and removal. `mode:remove` uses exif-remover alias.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { readExif, stripMetadata } from "./helpers/exif";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = input.files ?? [];
  if (!files.length) throw new Error("Drop an image to inspect.");
  const file = files[0];
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const mode = String((input.options as Record<string, unknown> | undefined)?.mode ?? "view");

  const data = await readExif(bytes);
  const entries = Object.entries(data);
  const table = `| Field | Value |\n| --- | --- |\n${entries.map(([k, v]) => `| ${k} | ${String(v)} |`).join("\n") || "| none | No EXIF found |"}`;

  if (mode === "remove") {
    const result = await stripMetadata(file, bytes, ctx);
    return {
      files: [{ name: `clean-${file.name.replace(/\.[^.]+$/, "")}.${result.blob.type === "image/png" ? "png" : file.name.split(".").pop()}`, blob: result.blob }],
      text: `Metadata removed. Method: ${result.method}.`,
      json: { removedFields: entries.length, method: result.method },
      metadata: { fields: entries.length, removed: result.removed },
      notice: result.method.startsWith("JPEG") || result.method.startsWith("PNG")
        ? "The container was rewritten; pixels were not re-encoded."
        : "This format was re-encoded to remove metadata, which can change pixel values.",
    };
  }

  const gpsKeys = entries.filter(([k]) => /gps|latitude|longitude/i.test(k));
  return {
    text: table,
    json: data,
    metadata: { fields: entries.length, hasGps: gpsKeys.length > 0 },
    notice: gpsKeys.length ? "This image contains location fields. Use EXIF Remover before sharing." : undefined,
  };
};
export default impl;
