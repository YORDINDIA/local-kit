// Per-page visual comparison with pixel difference scoring.

import type { ToolImplementation, ToolResult, ToolRunContext } from "../../core/types";
import {
  assertAlive, canvasToBlob, makeCanvas, numberOpt, parseOptions, readBytes, requireFiles, report, stringOpt,
} from "./helpers/pdf";
import { openWithEmptyPassword, destroy } from "./helpers/pdfjs";

interface PageImage { page: number; width: number; height: number; pixels: Uint8ClampedArray }

async function rasterize(bytes: Uint8Array, scale: number, ctx: ToolRunContext): Promise<PageImage[]> {
  const doc = await openWithEmptyPassword(bytes);
  const out: PageImage[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      assertAlive(ctx);
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale });
      const w = Math.max(1, Math.floor(vp.width)), h = Math.max(1, Math.floor(vp.height));
      const canvas = makeCanvas(w, h);
      if (!canvas) throw new Error("Canvas is not available for comparison.");
      const c = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (!c) throw new Error("2D canvas context is unavailable.");
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      await page.render({ canvas: canvas as never, canvasContext: c as never, viewport: vp }).promise;
      out.push({ page: i, width: w, height: h, pixels: c.getImageData(0, 0, w, h).data });
      page.cleanup();
      report(ctx, (i / doc.numPages) * 50, `Rendered page ${i}`);
    }
  } finally { await destroy(doc); }
  return out;
}

function score(a: PageImage, b: PageImage): number {
  if (!a || !b) return 100;
  const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
  let different = 0;
  const step = 4 * 4; // sample every 4th pixel
  let count = 0;
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const i = (y * a.width + x) * 4;
      const j = (y * b.width + x) * 4;
      const d = Math.abs(a.pixels[i] - b.pixels[j]) + Math.abs(a.pixels[i + 1] - b.pixels[j + 1]) + Math.abs(a.pixels[i + 2] - b.pixels[j + 2]);
      if (d > 30) different += 1;
      count += 1;
    }
  }
  void step;
  return count ? Math.round((different / count) * 10000) / 100 : 0;
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = requireFiles(input, 2);
  const o = parseOptions(input);
  const scale = numberOpt(o, "scale", 1);
  const [left, right] = await Promise.all([
    rasterize(await readBytes(files[0], ctx), scale, ctx),
    rasterize(await readBytes(files[1], ctx), scale, ctx),
  ]);
  assertAlive(ctx);
  const total = Math.max(left.length, right.length);
  const rows = [];
  const diffs: Array<{ name: string; blob: Blob }> = [];
  for (let i = 0; i < total; i++) {
    assertAlive(ctx);
    const a = left[i], b = right[i];
    const value = score(a, b);
    rows.push({ page: i + 1, changePercent: value, status: a && b ? (value === 0 ? "identical" : "changed") : "missing" });
    const view = stringOpt(o, "view", "summary");
    if (view === "diff" && a && b) {
      const canvas = makeCanvas(a.width, a.height);
      if (canvas) {
        const c = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
        if (c) {
          const base = new ImageData(new Uint8ClampedArray(a.pixels), a.width, a.height);
          c.putImageData(base, 0, 0);
          const overlay = c.getImageData(0, 0, a.width, a.height);
          for (let p = 0; p < overlay.data.length; p += 4) {
            const d = Math.abs(overlay.data[p] - b.pixels[p]) + Math.abs(overlay.data[p + 1] - b.pixels[p + 1]) + Math.abs(overlay.data[p + 2] - b.pixels[p + 2]);
            if (d > 30) { overlay.data[p] = 255; overlay.data[p + 1] = 0; overlay.data[p + 2] = 0; }
          }
          c.putImageData(overlay, 0, 0);
          diffs.push({ name: `diff-page-${i + 1}.png`, blob: await canvasToBlob(canvas, "image/png") });
        }
      }
    }
    report(ctx, 50 + ((i + 1) / total) * 50, `Page ${i + 1}`);
  }
  const table = `| Page | Change | Status |\n| --- | --- | --- |\n${rows.map((r) => `| ${r.page} | ${r.changePercent}% | ${r.status} |`).join("\n")}`;
  return {
    text: table,
    json: { files: [files[0].name, files[1].name], pages: rows },
    files: diffs.length > 1 ? [{ name: "diffs.zip", blob: await (await import("./helpers/pdf")).zipBlobs(diffs, ctx) }] : diffs,
    metadata: { pages: rows.length, changed: rows.filter((r) => r.status === "changed").length },
  };
};
export default impl;
