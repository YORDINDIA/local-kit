// Redact emails, phones, cards, names and custom terms from text.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { RULES, redactText } from "./helpers/redact-text";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const text = input.text ?? "";
  if (!text.trim()) throw new Error("Paste some text to redact.");
  const o = (input.options ?? {}) as Record<string, unknown>;
  const selected = Array.isArray(o.rules)
    ? o.rules.map(String)
    : typeof o.rules === "string"
      ? o.rules.split(/[,\s]+/).filter(Boolean)
      : RULES.map((r) => r.id);
  const custom = typeof o.customTerms === "string"
    ? o.customTerms.split(/\n|[;,]/).map((s) => s.trim()).filter(Boolean)
    : Array.isArray(o.customTerms) ? o.customTerms.map(String) : [];
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const result = redactText(text, selected, String(o.marker ?? "[REDACTED]"), custom);
  return {
    text: result.text,
    json: result,
    metadata: { characters: result.text.length, replacements: Object.values(result.counts).reduce((a, b) => a + b, 0) },
    notice: "Redaction replaces characters in the output text. The original input is not retained.",
  };
};
export default impl;
