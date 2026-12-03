import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "./helpers/canvas";
import { CB_TYPES, parseColor, rgbToHex, simulateColor } from "../design/helpers/color";
import { applyEffect } from "./helpers/effects";
import { encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Image preview (default) and palette simulation (mode: palette).
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const type = String(options.type ?? "deuteranopia");
  if (!CB_TYPES.includes(type)) throw new Error(`Unknown colour-vision type "${type}". Use ${CB_TYPES.join(", ")}.`);
  if (String(options.mode ?? "") === "palette" || !input.files?.length) {
    const raw = String(input.text ?? "").trim();
    if (!raw) throw new Error("Enter one colour per line, for example #ff6b6b, rgb(40,90,200).");
    const colors = raw.split(/[\n,;]+/).map((value) => value.trim()).filter(Boolean);
    if (!colors.length || colors.length > 40) throw new Error("Enter between 1 and 40 colours.");
    const rows = colors.map((color) => {
      const simulated = rgbToHex(simulateColor(color, type));
      return { original: rgbToHex(parseColor(color)), simulated };
    });
    const html = `<div style="display:flex;gap:8px;flex-wrap:wrap">${rows.map((row) =>
      `<div style="text-align:center;font:12px system-ui"><div style="width:72px;height:72px;background:${row.original}"></div><code>${escapeHtml(row.original)}</code><div style="width:72px;height:72px;background:${row.simulated}"></div><code>${escapeHtml(row.simulated)}</code></div>`).join("")}</div>`;
    return {
      text: rows.map((row) => `${row.original} -> ${row.simulated}`).join("\n"),
      json: { type, rows },
      html,
      preview: { kind: "html", data: html, caption: `${type} simulation` },
      metadata: { type, colors: rows.length },
    };
  }
  const file = getFiles(input, 1, 1)[0];
  const [image] = await loadImages([file], ctx.signal, ctx);
  await applyEffect(image.canvas, "colorblind", { type }, ctx.signal, ctx);
  const output = await encodeCanvas(image.canvas, `${file.name.replace(/\.[^.]+$/, "")}-${type}`, "png", 1, ctx.signal);
  return {
    files: [output],
    preview: { kind: "image", data: output.blob, mime: output.blob.type, caption: `${type} simulation` },
    metadata: { type },
  };
};
export default impl;
