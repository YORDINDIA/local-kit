import type { ToolImplementation, ToolResult } from "../../core/types";
import { readBytes, requireFiles } from "./helpers/pdf";
import { extractText } from "./helpers/pdfjs";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const pages = await extractText(await readBytes(file, ctx), ctx);
  const perPage = pages.map((p) => {
    const words = p.text.trim() ? p.text.trim().split(/\s+/) : [];
    return { page: p.page, words: words.length, characters: p.text.length };
  });
  const all = pages.map((p) => p.text).join(" ");
  const words = all.trim() ? all.trim().split(/\s+/) : [];
  const charsNoSpaces = all.replace(/\s/g, "").length;
  const sentences = (all.match(/[.!?]+/g) ?? []).length;
  const json: Record<string, unknown> = {
    words: words.length,
    characters: all.length,
    charactersNoSpaces: charsNoSpaces,
    sentences,
    pages: pages.length,
    readingMinutes: Math.max(1, Math.ceil(words.length / 200)),
    perPage,
    uniqueWords: new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""))).size,
  };
  return {
    text: `Words: ${json.words}\nCharacters: ${json.characters}\nCharacters (no spaces): ${charsNoSpaces}\nSentences: ${sentences}\nPages: ${pages.length}\nReading time: ${json.readingMinutes} min`,
    json,
    metadata: { words: words.length, pages: pages.length },
  };
};
export default impl;
