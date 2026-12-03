import { checkCancelled } from "../images/helpers/canvas";
import type { ToolImplementation, ToolResult } from "../../core/types";
import { escapeHtml } from "../images/helpers/canvas";
import { accessibleForeground, parseColor, rgbToHex, wcag } from "./helpers/color";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  checkCancelled(ctx.signal);
  const foreground = String(options.foreground ?? options.color ?? input.text ?? "#111827").trim();
  const background = String(options.background ?? "#ffffff").trim();
  const result = wcag(foreground, background);
  const suggested = accessibleForeground(background);
  const lines = [
    `Foreground: ${rgbToHex(parseColor(foreground))}`,
    `Background: ${rgbToHex(parseColor(background))}`,
    `Contrast ratio: ${result.ratio}:1`,
    `AA normal text (4.5:1): ${result.aaNormal ? "PASS" : "FAIL"}`,
    `AA large text (3:1): ${result.aaLarge ? "PASS" : "FAIL"}`,
    `AAA normal text (7:1): ${result.aaaNormal ? "PASS" : "FAIL"}`,
    `AAA large text (4.5:1): ${result.aaaLarge ? "PASS" : "FAIL"}`,
    `Non-text UI (3:1): ${result.nonText ? "PASS" : "FAIL"}`,
    `Suggested accessible foreground: ${suggested} (${wcag(suggested, background).ratio}:1)`,
  ];
  const html = `<div style="font:14px system-ui"><div style="padding:28px;border-radius:12px;background:${escapeHtml(background)};color:${escapeHtml(foreground)};font-size:22px">Aa — The quick brown fox</div><pre>${escapeHtml(lines.join("\n"))}</pre></div>`;
  ctx.onProgress?.(100, "Contrast checked");
  return {
    text: lines.join("\n"),
    html,
    json: { foreground, background, ...result, suggested },
    preview: { kind: "html", data: html, caption: `${result.ratio}:1` },
    metadata: { ratio: result.ratio, aaNormal: result.aaNormal, aaLarge: result.aaLarge, aaaNormal: result.aaaNormal },
  };
};
export default impl;
