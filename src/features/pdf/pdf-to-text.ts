// Canonical impl for text extraction, word counting and HTML conversion.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseOptions, readBytes, requireFiles, stringOpt } from "./helpers/pdf";
import { extractText } from "./helpers/pdfjs";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const mode = stringOpt(o, "mode", "text");
  const pagesRaw = stringOpt(o, "pages", "");
  const selected = pagesRaw ? pagesRaw.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0) : undefined;
  const extracted = await extractText(await readBytes(file, ctx), ctx, selected);

  if (mode === "word-counter") {
    const perPage = extracted.map((p) => {
      const words = p.text.trim() ? p.text.trim().split(/\s+/) : [];
      return { page: p.page, words: words.length, characters: p.text.length };
    });
    const all = extracted.map((p) => p.text).join(" ");
    const words = all.trim() ? all.trim().split(/\s+/) : [];
    const sentences = (all.match(/[.!?]+/g) ?? []).length;
    const json = {
      words: words.length,
      characters: all.length,
      charactersNoSpaces: all.replace(/\s/g, "").length,
      sentences,
      pages: extracted.length,
      readingMinutes: Math.max(1, Math.ceil(words.length / 200)),
      uniqueWords: new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""))).size,
      perPage,
    };
    return {
      text: `Words: ${json.words}\nCharacters: ${json.characters}\nCharacters (no spaces): ${json.charactersNoSpaces}\nSentences: ${sentences}\nPages: ${json.pages}\nReading time: ${json.readingMinutes} min`,
      json,
      metadata: { words: json.words, pages: json.pages },
    };
  }

  if (mode === "to-html") {
    const body = extracted.map((p) => {
      const paras = p.text.split(/\s{2,}|\n+/).map((s) => s.trim()).filter(Boolean);
      return `<section class="pdf-page" data-page="${p.page}">\n${paras.map((t) => `  <p>${escapeHtml(t)}</p>`).join("\n")}\n</section>`;
    }).join("\n");
    const html = `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${escapeHtml(file.name)}</title></head>\n<body>\n${body}\n</body>\n</html>`;
    return {
      html,
      preview: { kind: "html", data: html },
      files: [{ name: "document.html", blob: new Blob([html], { type: "text/html" }) }],
      metadata: { pages: extracted.length },
      notice: "The text layer becomes plain paragraphs. Images and tables are not preserved.",
    };
  }

  const joiner = stringOpt(o, "separator", "\n\n") === "space" ? " " : "\n\n";
  const text = extracted.map((p) => (extracted.length > 1 ? `--- Page ${p.page} ---\n${p.text}` : p.text)).join(joiner);
  return {
    text,
    metadata: { pages: extracted.length, characters: text.length, words: text.trim() ? text.trim().split(/\s+/).length : 0 },
    notice: extracted.some((p) => !p.text)
      ? "Some pages have no text layer. Scanned pages require OCR, which is not available in the browser."
      : undefined,
  };
};
export default impl;
