import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseNumber } from "./helpers/canvas";
import { splitCanvas } from "./helpers/geometry";
import { encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Cut an image into a grid of tiles and download every tile.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  const rows = Math.max(1, Math.min(100, Math.round(parseNumber(options.rows, 3, 1, 100))));
  const columns = Math.max(1, Math.min(100, Math.round(parseNumber(options.columns, 3, 1, 100))));
  const tiles = splitCanvas(image.canvas, rows, columns, ctx.signal);
  const outputs = [];
  for (let index = 0; index < tiles.length; index++) {
    const label = `tile-${String(Math.floor(index / columns) + 1).padStart(2, "0")}-${String((index % columns) + 1).padStart(2, "0")}`;
    outputs.push(await encodeCanvas(tiles[index], label, parseLocal(options.format), parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal));
    ctx.onProgress?.(20 + ((index + 1) / tiles.length) * 75, `Tile ${index + 1}/${tiles.length}`);
  }
  return {
    files: outputs,
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { rows, columns, tiles: tiles.length, tileWidth: tiles[0].width, tileHeight: tiles[0].height },
  };
};
function parseLocal(value: unknown): "png" | "jpeg" | "webp" {
  const raw = String(value ?? "png").toLowerCase();
  return raw === "jpeg" || raw === "jpg" || raw === "webp" ? raw as "jpeg" | "webp" : "png";
}
export default impl;
