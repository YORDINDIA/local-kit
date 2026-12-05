// Byte rules for text export formats, used by export-text-bytes.spec.ts.
// txt and md have no grammar. For these formats the rule checks UTF-8 validity, no NUL byte, and non-empty output only.
import type { Page } from "@playwright/test";

export type TextFormat = "txt" | "md" | "json" | "csv" | "svg";

/** Returns null when the bytes are non-empty, valid strict UTF-8, and contain no NUL byte. */
export function utf8Problem(bytes: Uint8Array): string | null {
  if (bytes.length === 0) return "file is empty";
  if (bytes.includes(0)) return "file contains a NUL byte";
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "file is not valid UTF-8";
  }
  return null;
}

/** Returns null when the text parses as JSON. */
export function jsonProblem(text: string): string | null {
  try {
    JSON.parse(text);
    return null;
  } catch (error) {
    return `JSON.parse failed: ${(error as Error).message}`;
  }
}

/** RFC 4180 parser. Handles quoted fields, doubled quotes, and line breaks inside quotes. Returns null on an unterminated quote. */
export function parseCsv(text: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        quoted = false; i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (ch === '"') { quoted = true; i += 1; continue; }
    if (ch === ",") { row.push(field); field = ""; i += 1; continue; }
    if (ch === "\r" || ch === "\n") {
      row.push(field); rows.push(row); row = []; field = "";
      i += ch === "\r" && text[i + 1] === "\n" ? 2 : 1;
      continue;
    }
    field += ch; i += 1;
  }
  if (quoted) return null;
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

/** CSV rule: non-empty, every row has the same field count, at least one data row after the first row. */
export function csvProblem(text: string): string | null {
  if (text.trim() === "") return "CSV is empty";
  const rows = parseCsv(text);
  if (rows === null) return "CSV has an unterminated quoted field";
  if (rows.length < 2) return `CSV has ${rows.length} row(s), expected a header and at least one data row`;
  const width = rows[0].length;
  const bad = rows.findIndex((r) => r.length !== width);
  if (bad !== -1) return `row ${bad + 1} has ${rows[bad].length} fields, row 1 has ${width}`;
  return null;
}

/** Runs in the page. Must stay self-contained: Playwright serialises the function source. */
export function svgInPage(text: string): string | null {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) return "XML parser error";
  const root = doc.documentElement;
  if (!root) return "no root element";
  if (root.localName !== "svg") return `root element is <${root.localName}>, expected <svg>`;
  return null;
}

/** Returns null when the file passes the rule for its format. Otherwise returns the first failing check. */
export async function textProblem(page: Page, format: TextFormat, bytes: Buffer): Promise<string | null> {
  const encoding = utf8Problem(bytes);
  if (encoding) return encoding;
  const text = bytes.toString("utf8");
  if (format === "txt" || format === "md") return null;
  if (format === "json") return jsonProblem(text);
  if (format === "csv") return csvProblem(text);
  return page.evaluate(svgInPage, text);
}
