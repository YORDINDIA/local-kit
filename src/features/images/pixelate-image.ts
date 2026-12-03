import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseNumber } from "./helpers/canvas";
import { applyEffect, applyRegions, type Region } from "./helpers/effects";
import { encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Pixelate Image (whole image) and Blur & Redact scope="selection".
function readRegions(value: unknown): Region[] {
  let raw = value;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { throw new Error("Regions must be a JSON array of {x,y,width,height} values in 0..1."); }
  }
  if (!Array.isArray(raw)) return [{ x: 0.25, y: 0.25, width: 0.5, height: 0.5 }];
  return raw.map((item) => {
    const entry = item as Record<string, unknown>;
    const x = parseNumber(entry.x, 0.25, 0, 1), y = parseNumber(entry.y, 0.25, 0, 1);
    return { x, y, width: parseNumber(entry.width, 0.5, 0.01, 1), height: parseNumber(entry.height, 0.5, 0.01, 1) };
  });
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  const scope = String(options.scope ?? "full");
  if (scope === "selection") {
    await applyRegions(image.canvas, readRegions(options.regions), "pixelate", { size: parseNumber(options.size, 14, 2, 128) }, ctx.signal);
  } else {
    await applyEffect(image.canvas, "pixelate", { size: parseNumber(options.size, 10, 2, 128) }, ctx.signal, ctx);
  }
  const output = await encodeCanvas(image.canvas, `${image.name.replace(/\.[^.]+$/, "")}-pixelated`, "png", 1, ctx.signal);
  return {
    files: [output],
    preview: { kind: "image", data: output.blob, mime: output.blob.type, caption: output.name },
    metadata: { scope, size: parseNumber(options.size, 10, 2, 128) },
  };
};
export default impl;
