import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  try {
    const count = Math.max(1, Math.min(100, Math.round(num(o, "count", 12))));
    const columns = Math.max(1, Math.min(count, Math.round(num(o, "columns", 4))));
    const rows = Math.ceil(count / columns);
    const cellWidth = Math.max(80, Math.round(num(o, "cellWidth", 320)));
    const cellHeight = Math.round((cellWidth * source.height) / Math.max(1, source.width));
    const labelHeight = 24;
    const canvas = canvasOf(cellWidth * columns, (cellHeight + labelHeight) * rows);
    const g = canvas.getContext("2d");
    const frameCanvas = canvasOf(source.width, source.height);
    if (!g) throw new Error("Canvas 2D is not available.");
    g.fillStyle = "#111827"; g.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < count; i += 1) {
      const at = (source.duration * (i + 0.5)) / count;
      await seekVideo(source.video, at, ctx.signal);
      drawFrame(source.video, frameCanvas);
      const x = (i % columns) * cellWidth;
      const y = Math.floor(i / columns) * (cellHeight + labelHeight);
      g.drawImage(frameCanvas, x, y, cellWidth, cellHeight);
      g.fillStyle = "#f8fafc"; g.font = "14px system-ui";
      g.fillText(`${at.toFixed(1)} s`, x + 8, y + cellHeight + 17);
      ctx.onProgress?.((i + 1) / count, `Thumbnail ${i + 1}/${count}`);
    }
    const blob = await canvasToBlob(canvas, "image/png");
    return { files: [{ name: "video-thumbnails.png", blob }], preview: { kind: "image", data: URL.createObjectURL(blob), mime: "image/png", width: canvas.width, height: canvas.height, caption: `${count} evenly spaced thumbnails` }, json: { count, columns, rows, cellWidth, cellHeight, duration: round(source.duration, 4) } };
  } finally { releaseVideo(source); }
});
export default impl;
