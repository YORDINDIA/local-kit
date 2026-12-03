import type { ToolImplementation, ToolResult } from "../../core/types";
import { canvasToBlob, escapeHtml, get2d, makeCanvas, parseNumber } from "./helpers/canvas";
import { extractPalette, describeSwatches, swatchCss } from "./helpers/palette";
import { cssColor } from "./helpers/color";
import { getFiles, loadImages } from "./helpers/tool-kit";

// Color Extractor (mode: colors) and Palette from Image.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  const count = Math.max(1, Math.min(16, Math.round(parseNumber(options.count, 5, 1, 16))));
  const swatches = extractPalette(image.canvas, count, ctx.signal);
  const strip = makeCanvas(Math.max(1, swatches.length * 160), 200);
  const stripCtx = get2d(strip);
  swatches.forEach((swatch, index) => {
    stripCtx.fillStyle = cssColor(swatch.hex);
    stripCtx.fillRect(index * 160, 0, 160, 140);
    stripCtx.fillStyle = "#111827";
    stripCtx.font = "14px system-ui";
    stripCtx.textAlign = "center";
    stripCtx.fillText(swatch.hex, index * 160 + 80, 170);
  });
  const png = await canvasToBlob(strip, "png", 1, ctx.signal);
  const html = `<div style="display:flex;gap:4px">${swatches.map((swatch) =>
    `<div style="width:96px;text-align:center;font:12px system-ui"><div style="height:96px;background:${escapeHtml(swatch.hex)}"></div><code>${escapeHtml(swatch.hex)}</code><br>${swatch.percent}%</div>`).join("")}</div>`;
  return {
    text: `${describeSwatches(swatches)}\n\n${swatchCss(swatches)}`,
    html,
    json: swatches,
    files: [{ name: "palette.png", blob: png }],
    preview: { kind: "html", data: html, caption: `${swatches.length} dominant colours` },
    metadata: { colors: swatches.length, dominant: swatches[0]?.hex ?? "" },
  };
};
export default impl;
