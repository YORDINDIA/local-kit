import type { ToolImplementation } from "../../core/types";
import { computed, str, num, bool } from "../utilities/helpers/core";
import { hashtags, mentions, toHashtag, splitThread, CHAR_LIMITS } from "./helpers/text";

function lineBreaks(text: string, width: number): string {
  return text.split(/\r?\n/u).map((paragraph) => {
    const words = paragraph.trim().split(/\s+/u);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (current.length + word.length + 1 > width && current) { lines.push(current); current = word; }
      else current = candidate;
    }
    if (current) lines.push(current);
    return lines.join("\n");
  }).join("\n\n");
}

const impl: ToolImplementation = computed((o, text) => {
  const mode = str(o, "mode", "caption");
  const platform = str(o, "platform", "instagram");
  const limit = CHAR_LIMITS.find((entry) => entry.platform.toLowerCase().includes(platform.toLowerCase()))?.limit ?? 2200;
  if (mode === "line-break-formatter") {
    const formatted = lineBreaks(text, Math.max(10, num(o, "width", 32)));
    return { mode, characters: [...formatted].length, formatted };
  }
  if (mode === "hashtag-formatter") {
    const source = text || str(o, "words", "");
    const tags = [...new Set(source.split(/[,;\n]+/u).map((entry) => toHashtag(entry)).filter((tag) => tag.length > 1))];
    return { mode, count: tags.length, hashtags: tags, formatted: tags.join(" ") };
  }
  if (mode === "thread-splitter") {
    const parts = splitThread(text, Math.max(20, num(o, "limit", 280)), bool(o, "numbered", true));
    return { mode, parts: parts.length, posts: parts, formatted: parts.join("\n\n---\n\n") };
  }
  return { mode: "caption", platform, limit, characters: [...text].length, remaining: limit - [...text].length, hashtags: hashtags(text), mentions: mentions(text), formatted: lineBreaks(text, Math.max(10, num(o, "width", 36))) };
});
export default impl;
