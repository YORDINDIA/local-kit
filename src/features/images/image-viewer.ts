import type { ToolImplementation, ToolResult } from "../../core/types";
import { blobToDataUrl, escapeHtml } from "./helpers/canvas";
import { getFiles, loadImages } from "./helpers/tool-kit";
import { canvasToBlob } from "./helpers/canvas";

// Keyboard-driven viewer. Images are embedded as data URLs; no network calls.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = getFiles(input, 1, 200);
  const images = await loadImages(files, ctx.signal, ctx);
  const sources: string[] = [];
  for (let index = 0; index < images.length; index++) {
    const blob = await canvasToBlob(images[index].canvas, "png", 1, ctx.signal);
    sources.push(await blobToDataUrl(blob));
    ctx.onProgress?.(20 + ((index + 1) / images.length) * 70, `Prepared ${index + 1}/${images.length}`);
  }
  const items = sources.map((src, index) =>
    `<figure><img src="${src}" alt="${escapeHtml(images[index].name)}"><figcaption>${escapeHtml(images[index].name)} — ${images[index].canvas.width}×${images[index].canvas.height}</figcaption></figure>`).join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Image viewer</title><style>
  body{margin:0;background:#141922;color:#eef2f7;font:15px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}
  figure{margin:0;text-align:center;max-width:96vw}img{max-width:96vw;max-height:80vh;object-fit:contain;border-radius:8px}
  figcaption{opacity:.8;padding:12px}
  </style></head><body><main>${items}</main></body></html>`;
  return {
    html,
    files: [{ name: "image-viewer.html", blob: new Blob([html], { type: "text/html" }) }],
    preview: { kind: "html", data: html, caption: `${images.length} image${images.length === 1 ? "" : "s"}` },
    metadata: { images: images.length },
    notice: "Use the workspace arrow keys to move between images when a viewer surface is available.",
  };
};
export default impl;
