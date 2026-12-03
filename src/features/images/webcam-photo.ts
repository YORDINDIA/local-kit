import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, get2d, makeCanvas } from "./helpers/canvas";
import { baseName, getFiles, loadImages } from "./helpers/tool-kit";

// Camera frames are captured by webcam-photo.surface.tsx and delivered as a
// File. The implementation itself never touches the DOM, so it works in a worker.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = getFiles(input, 1, 10);
  const images = await loadImages(files, ctx.signal, ctx);
  const outputs = [];
  for (let index = 0; index < images.length; index++) {
    const blob = await canvasToBlob(images[index].canvas, "png", 1, ctx.signal);
    outputs.push({ name: `${baseName(images[index].name)}-photo.png`, blob });
    ctx.onProgress?.(20 + ((index + 1) / images.length) * 75, `Photo ${index + 1}/${images.length}`);
  }
  return {
    files: outputs,
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { photos: outputs.length, width: images[0].canvas.width, height: images[0].canvas.height },
  };
};
export default impl;

// Exported for the surface: turn a captured bitmap into a File without DOM
// access inside this module's top level.
export async function capturedFrameToBlob(source: CanvasImageSource): Promise<Blob> {
  const canvas = makeCanvas((source as ImageBitmap).width || (source as HTMLVideoElement).videoWidth, (source as ImageBitmap).height || (source as HTMLVideoElement).videoHeight);
  get2d(canvas).drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas, "png", 1);
}
