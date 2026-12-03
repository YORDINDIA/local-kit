import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { canvasToBlob, parseNumber, report } from "./helpers/canvas";
import { decodeGif, encodeGif } from "./helpers/gif";
import { getFiles, loadImages } from "./helpers/tool-kit";

// GIF Maker (image sequence -> GIF) and GIF Frame Extractor (source: frames).
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const source = String(options.source ?? "sequence");
  if (source === "frames") {
    const file = getFiles(input, 1, 1)[0];
    const frames = await decodeGif(file, file.name, ctx.signal, ctx);
    const outputs = [];
    for (let index = 0; index < frames.length; index++) {
      const frame = frames[index];
      const blob = await canvasToBlob(frame.canvas, "png", 1, ctx.signal);
      outputs.push({ name: `frame-${String(index + 1).padStart(3, "0")}.png`, blob });
      report(ctx, 60 + ((index + 1) / frames.length) * 35, `Frame ${index + 1}/${frames.length}`);
    }
    return {
      files: [{ name: "gif-frames.zip", blob: await buildZip(outputs, ctx.signal, ctx) }],
      preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
      metadata: { frames: frames.length, delays: frames.map((frame) => frame.delay).join(",") },
    };
  }
  const files = getFiles(input, 2, 600);
  const images = await loadImages(files, ctx.signal, ctx);
  const blob = await encodeGif(images.map((image) => image.canvas), {
    delay: parseNumber(options.delay, 200, 20, 10000),
    colors: parseNumber(options.colors, 128, 2, 256),
    repeat: parseNumber(options.repeat, 0, -1, 1000),
    loop: options.loop !== false,
    optimize: options.optimize !== false,
  }, ctx.signal, ctx);
  return {
    files: [{ name: "animation.gif", blob }],
    preview: { kind: "image", data: blob, mime: "image/gif", caption: `${images.length} frames` },
    metadata: { frames: images.length, delay: parseNumber(options.delay, 200, 20, 10000), width: images[0].canvas.width, height: images[0].canvas.height },
  };
};
export default impl;
