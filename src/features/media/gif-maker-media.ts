import alias_0 from "./video-to-gif";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "video": alias_0,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["source"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";
import { encodeGif, canvasToFrame, decodeGifFrames } from "./helpers/gif";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const files = input.files ?? [];
  if (files.length < 2) throw new Error("Choose at least two images.");
  const o = input.options ?? {};
  const delay = Math.max(20, num(o, "delay", 200));
  const width = Math.max(32, Math.min(1200, num(o, "width", 480)));
  const frames = [];
  for (let i = 0; i < files.length; i += 1) {
    const bitmap = await createImageBitmap(files[i]);
    try {
      const height = Math.max(32, Math.round((width * bitmap.height) / Math.max(1, bitmap.width)));
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      const g = canvas.getContext("2d");
      if (!g) throw new Error("Canvas 2D is not available.");
      g.fillStyle = str(o, "background", "#ffffff"); g.fillRect(0, 0, width, height);
      const scale = Math.min(width / bitmap.width, height / bitmap.height);
      const dw = bitmap.width * scale; const dh = bitmap.height * scale;
      g.drawImage(bitmap, (width - dw) / 2, (height - dh) / 2, dw, dh);
      frames.push(canvasToFrame(canvas, delay));
    } finally { bitmap.close(); }
    ctx.onProgress?.(((i + 1) / files.length) * 0.6, `Image ${i + 1}/${files.length}`);
  }
  const gif = await encodeGif(frames, { colors: num(o, "colors", 128), ctx });
  return { files: [{ name: "images-to.gif", blob: gif }], preview: { kind: "image", data: URL.createObjectURL(gif), mime: "image/gif", caption: `${frames.length} images` }, json: { frames: frames.length, width, delayMs: delay } };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
