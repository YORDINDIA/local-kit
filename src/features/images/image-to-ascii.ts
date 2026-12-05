import type { ToolImplementation, ToolResult } from "../../core/types";
import { drawToCanvas, escapeHtml, get2d, parseNumber } from "./helpers/canvas";
import { getFiles, loadImages } from "./helpers/tool-kit";

const RAMPS: Record<string, string> = {
  standard: " .:-=+*#%@",
  blocks: " ░▒▓█",
  binary: " 01",
  minimal: " .#@",
};

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  const style = String(options.style ?? "standard");
  const ramp = RAMPS[style] ?? RAMPS.standard;
  const columns = Math.max(10, Math.min(400, Math.round(parseNumber(options.columns, 100, 10, 400))));
  const rows = Math.max(5, Math.min(300, Math.round(parseNumber(options.rows, columns * image.canvas.height / image.canvas.width / 2, 5, 300))));
  const small = drawToCanvas(image.canvas, columns, rows, "high");
  const data = get2d(small, true).getImageData(0, 0, columns, rows).data;
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    if ((y & 63) === 0) ctx.onProgress?.(20 + (y / rows) * 70, `Row ${y}/${rows}`);
    let line = "";
    for (let x = 0; x < columns; x++) {
      const p = (y * columns + x) * 4;
      if (data[p + 3] < 128) { line += " "; continue; }
      const lum = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
      line += ramp[Math.min(ramp.length - 1, Math.round(lum * (ramp.length - 1)))];
    }
    lines.push(line);
  }
  const text = lines.join("\n");
  const pre = `<pre style="background:#111820;color:#e6edf3;line-height:0.8;font-size:10px;padding:16px;overflow:auto">${escapeHtml(text)}</pre>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>ASCII art</title>
</head>
<body>
${pre}
</body>
</html>
`;
  ctx.onProgress?.(100, "ASCII art ready");
  return {
    text,
    html,
    preview: { kind: "text", data: text, caption: `${columns}×${rows} characters` },
    metadata: { columns, rows, style, characters: text.length },
  };
};
export default impl;
