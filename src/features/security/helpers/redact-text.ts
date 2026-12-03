// Text redaction patterns. Nothing is uploaded; replacement is local.

export interface RedactionRule { id: string; label: string; pattern: RegExp; group?: string }

export const RULES: RedactionRule[] = [
  { id: "email", label: "Email addresses", pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { id: "phone", label: "Phone numbers", pattern: /(?:\+?\d[\d\s().-]{7,}\d)/g },
  { id: "card", label: "Card numbers", pattern: /\b(?:\d[ -]?){13,19}\b/g },
  { id: "ssn", label: "US SSNs", pattern: /\b\d{3}-\d{2}-\d{4}\b/g },
  { id: "ip", label: "IPv4 addresses", pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
  { id: "url", label: "URLs", pattern: /https?:\/\/[^\s<>"']+/gi },
  { id: "date", label: "Dates", pattern: /\b\d{4}-\d{2}-\d{2}\b/g },
];

export function redactText(
  text: string,
  selected: string[],
  marker = "[REDACTED]",
  customTerms: string[] = [],
): { text: string; counts: Record<string, number> } {
  const counts: Record<string, number> = {};
  let out = text;
  for (const rule of RULES) {
    if (!selected.includes(rule.id)) continue;
    const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
    let n = 0;
    out = out.replace(pattern, () => { n += 1; return marker; });
    if (n) counts[rule.id] = n;
  }
  const terms = customTerms.map((t) => t.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  if (terms.length) {
    let n = 0;
    for (const term of terms) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(escaped, "gi");
      out = out.replace(pattern, () => { n += 1; return marker; });
    }
    if (n) counts.custom = n;
  }
  return { text: out, counts };
}
