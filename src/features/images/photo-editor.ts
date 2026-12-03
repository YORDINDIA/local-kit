import type { ToolImplementation, ToolResult } from "../../core/types";
import { cropCanvas, fitRect, frameCanvas, parseAspect, resizeCanvas, transformCanvas } from "./helpers/geometry";
import { get2d, parseNumber, parseFormat } from "./helpers/canvas";
import { applyEffect } from "./helpers/effects";
import { drawTextOverlay } from "./helpers/text-overlay";
import { encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Crop, adjust, filter, annotate and frame a photo in one pipeline.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  let canvas = image.canvas;
  const apply = (next: typeof canvas) => {
    canvas.width = next.width;
    canvas.height = next.height;
    get2d(canvas).drawImage(next, 0, 0);
  };
  const aspect = parseAspect(options.aspect);
  if (aspect || options.cropWidth || options.cropHeight) {
    const rect = fitRect(canvas.width, canvas.height, aspect);
    const x = options.x === undefined ? rect.x : parseNumber(options.x, rect.x, 0, canvas.width);
    const y = options.y === undefined ? rect.y : parseNumber(options.y, rect.y, 0, canvas.height);
    const w = options.cropWidth === undefined ? rect.width : parseNumber(options.cropWidth, rect.width, 1, canvas.width);
    const h = options.cropHeight === undefined ? rect.height : parseNumber(options.cropHeight, rect.height, 1, canvas.height);
    apply(cropCanvas(canvas, { x, y, width: Math.min(w, canvas.width - x), height: Math.min(h, canvas.height - y) }));
    ctx.onProgress?.(25, "Cropped");
  }
  if (options.degrees || options.flipH || options.flipV) {
    apply(transformCanvas(canvas, {
      degrees: parseNumber(options.degrees, 0, -360, 360),
      flipH: options.flipH === true, flipV: options.flipV === true,
      background: String(options.background ?? "#ffffff"),
    }, ctx.signal));
    ctx.onProgress?.(40, "Transformed");
  }
  if (options.width || options.height) {
    const width = parseNumber(options.width, canvas.width, 1, 16384);
    const height = options.height ? parseNumber(options.height, canvas.height, 1, 16384) : Math.round(canvas.height * width / canvas.width);
    apply(resizeCanvas(canvas, width, height, "cover", "#ffffff", ctx.signal));
    ctx.onProgress?.(55, "Resized");
  }
  if (options.effect && String(options.effect) !== "none") {
    await applyEffect(canvas, String(options.effect), {
      amount: Number(options.amount), levels: Number(options.levels), radius: Number(options.radius),
      size: Number(options.size), gamma: Number(options.gamma), hue: Number(options.hue),
      color: String(options.color ?? ""), type: String(options.type ?? ""),
    }, ctx.signal, ctx);
  }
  if (options.text) {
    drawTextOverlay(canvas, {
      text: String(options.text),
      position: String(options.position ?? "bottom") as "top" | "bottom" | "center" | "custom",
      fontFamily: String(options.fontFamily ?? "system-ui, sans-serif"),
      fontSize: parseNumber(options.fontSize, Math.max(18, canvas.height * 0.05), 1, 2000),
      color: String(options.textColor ?? "#ffffff"),
      background: String(options.textBackground ?? "#111827"),
      backgroundOpacity: parseNumber(options.backgroundOpacity, 0.72, 0, 1),
    });
  }
  if (options.frame === true || options.border) {
    apply(frameCanvas(canvas, {
      padding: parseNumber(options.padding, 16, 0, 200),
      border: parseNumber(options.border, 8, 0, 100),
      background: String(options.frameBackground ?? "#f3f0e8"),
      radius: parseNumber(options.radius, 0, 0, 500),
      shadowBlur: parseNumber(options.shadowBlur, 18, 0, 100),
    }));
  }
  const output = await encodeCanvas(canvas, `${file.name.replace(/\.[^.]+$/, "")}-edited`, parseFormat(options.format, "png"), parseNumber(options.quality, 0.95, 0.01, 1), ctx.signal);
  return {
    files: [output],
    preview: { kind: "image", data: output.blob, mime: output.blob.type, caption: output.name },
    metadata: { width: canvas.width, height: canvas.height, format: output.name.split(".").pop() ?? "png" },
  };
};
export default impl;
