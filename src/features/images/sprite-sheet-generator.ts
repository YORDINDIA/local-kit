import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, get2d, makeCanvas, parseNumber, report } from "./helpers/canvas";
import { baseName, getFiles, loadImages } from "./helpers/tool-kit";

// Pack images into one PNG with coordinates, CSS classes and a JSON atlas.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const files = getFiles(input, 1, 400);
  const images = await loadImages(files, ctx.signal, ctx);
  const columns = Math.max(1, Math.min(100, Math.round(parseNumber(options.columns, Math.ceil(Math.sqrt(images.length)), 1, 100))));
  const padding = Math.max(0, Math.min(100, Math.round(parseNumber(options.padding, 0, 0, 100))));
  const cellW = Math.max(...images.map((image) => image.canvas.width)) + padding * 2;
  const cellH = Math.max(...images.map((image) => image.canvas.height)) + padding * 2;
  const rows = Math.ceil(images.length / columns);
  const sheet = makeCanvas(cellW * columns, cellH * rows);
  const sheetCtx = get2d(sheet);
  sheetCtx.fillStyle = "transparent";
  const frames: Record<string, { x: number; y: number; width: number; height: number }> = {};
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    const col = index % columns, row = Math.floor(index / columns);
    const x = col * cellW + padding, y = row * cellH + padding;
    sheetCtx.drawImage(image.canvas, x, y, image.canvas.width, image.canvas.height);
    frames[baseName(image.name)] = { x, y, width: image.canvas.width, height: image.canvas.height };
    report(ctx, 20 + ((index + 1) / images.length) * 60, `Packed ${index + 1}/${images.length}`);
  }
  const png = await canvasToBlob(sheet, "png", 1, ctx.signal);
  const prefix = String(options.className ?? "sprite");
  const css = Object.entries(frames).map(([name, rect]) =>
    `.${prefix}-${name.replace(/[^\w-]/g, "-")}{width:${rect.width}px;height:${rect.height}px;background-image:url('sprite-sheet.png');background-position:-${rect.x}px -${rect.y}px;}`).join("\n");
  const json = JSON.stringify({ meta: { image: "sprite-sheet.png", size: { w: sheet.width, h: sheet.height }, scale: 1 }, frames }, null, 2);
  return {
    files: [
      { name: "sprite-sheet.png", blob: png },
      { name: "sprite-sheet.css", blob: new Blob([css], { type: "text/css" }) },
      { name: "sprite-sheet.json", blob: new Blob([json], { type: "application/json" }) },
    ],
    preview: { kind: "image", data: png, mime: png.type, caption: `${images.length} sprites` },
    metadata: { images: images.length, columns, rows, width: sheet.width, height: sheet.height },
  };
};
export default impl;
