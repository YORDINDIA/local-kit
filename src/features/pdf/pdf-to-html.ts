import type { ToolImplementation } from "../../core/types";
import { readBytes, requireFiles } from "./helpers/pdf";
import { extractText } from "./helpers/pdfjs";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

const impl: ToolImplementation = async (input, ctx) => {
  const file = requireFiles(input)[0];
  const pages = await extractText(await readBytes(file, ctx), ctx);
  const body = pages.map((p) => {
    const paragraphs = p.text.split(/\s{2,}|\n+/).map((s) => s.trim()).filter(Boolean);
    return `<section class="pdf-page" data-page="${p.page}">\n${paragraphs.map((t) => `  <p>${escapeHtml(t)}</p>`).join("\n")}\n</section>`;
  }).join("\n");
  const html = `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${escapeHtml(file.name)}</title></head>\n<body>\n${body}\n</body>\n</html>`;
  return {
    html,
    preview: { kind: "html", data: html },
    files: [{ name: "document.html", blob: new Blob([html], { type: "text/html" }) }],
    metadata: { pages: pages.length },
    notice: "Only the embedded text layer is converted. Images and tables become plain paragraphs.",
  };
};
export default impl;
