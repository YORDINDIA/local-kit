import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseNumber } from "./helpers/canvas";
import { applyRegions, type Region } from "./helpers/effects";
import { encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Blur & Redact: hide faces, names and numbers in marked regions.
function readRegions(value: unknown): Region[] {
  let raw = value;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { throw new Error("Regions must be a JSON array of {x,y,width,height} values in 0..1."); }
  }
  if (!Array.isArray(raw) || !raw.length) throw new Error("Mark at least one region to redact.");
  return raw.map((item) => {
    const entry = item as Record<string, unknown>;
    return {
      x: parseNumber(entry.x, 0, 0, 1), y: parseNumber(entry.y, 0, 0, 1),
      width: parseNumber(entry.width, 0.2, 0.01, 1), height: parseNumber(entry.height, 0.1, 0.01, 1),
    };
  });
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  const mode = String(options.mode ?? "fill") as "fill" | "blur" | "pixelate";
  const regions = readRegions(options.regions ?? [{ x: options.x, y: options.y, width: options.width, height: options.height }]);
  await applyRegions(image.canvas, regions, mode, {
    color: String(options.color ?? "#000000"),
    radius: parseNumber(options.radius, 18, 1, 100),
    size: parseNumber(options.size, 14, 2, 128),
  }, ctx.signal);
  ctx.onProgress?.(100, "Regions redacted");
  const output = await encodeCanvas(image.canvas, `${image.name.replace(/\.[^.]+$/, "")}-redacted`, "png", 1, ctx.signal);
  return {
    files: [output],
    preview: { kind: "image", data: output.blob, mime: output.blob.type, caption: output.name },
    metadata: { mode, regions: regions.length },
  };
};
export default impl;
