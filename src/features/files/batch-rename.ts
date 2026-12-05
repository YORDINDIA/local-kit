// Pattern-based batch rename. Results are bundled as a ZIP.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { t } from "../../core/i18n";
import { makeZip } from "./helpers/zip";

interface RenameRule { find: string; replace: string }

function parseRules(raw: unknown): RenameRule[] {
  if (Array.isArray(raw)) {
    return raw.filter((r) => r && typeof r === "object").map((r) => ({ find: String((r as RenameRule).find ?? ""), replace: String((r as RenameRule).replace ?? "") }));
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return parseRules(parsed);
  } catch {
    return [{ find: raw, replace: "" }];
  }
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = input.files ?? [];
  if (!files.length) throw new Error(t("tool.rename.chooseFiles", input.locale));
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const prefix = String(opts.prefix ?? "");
  const suffix = String(opts.suffix ?? "");
  const start = Math.max(0, Number(opts.start) || 1);
  const pad = Math.max(1, Math.min(10, Number(opts.padding) || 2));
  const caseMode = String(opts.caseMode ?? "keep");
  const rules = parseRules(opts.rules);
  const keepExt = opts.keepExtension !== false;

  const renamed: Array<{ name: string; buffer: Uint8Array }> = [];
  const mapping: Array<{ from: string; to: string }> = [];
  for (let i = 0; i < files.length; i++) {
    if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    let base = files[i].name;
    const ext = base.includes(".") ? base.slice(base.lastIndexOf(".")) : "";
    if (keepExt) base = base.slice(0, base.length - ext.length);
    for (const rule of rules) {
      if (!rule.find) continue;
      base = base.split(rule.find).join(rule.replace);
    }
    if (prefix) base = `${prefix}${base}`;
    if (suffix) base = `${base}${suffix}`;
    const number = String(start + i).padStart(pad, "0");
    if (opts.numberPosition !== "none") {
      base = String(opts.numberPosition) === "before" ? `${number}-${base}` : `${base}-${number}`;
    }
    if (caseMode === "lower") base = base.toLowerCase();
    if (caseMode === "upper") base = base.toUpperCase();
    if (caseMode === "title") base = base.replace(/\b\w/g, (c) => c.toUpperCase());
    const final = `${base.replace(/[\\/:*?"<>|]/g, "_")}${keepExt ? ext : ""}`;
    renamed.push({ name: final, buffer: new Uint8Array(await files[i].arrayBuffer()) });
    mapping.push({ from: files[i].name, to: final });
    ctx.onProgress?.(((i + 1) / files.length) * 80, files[i].name);
  }
  const blob = await makeZip(renamed, 6, ctx);
  return {
    files: [{ name: "renamed.zip", blob }],
    text: mapping.map((m) => `${m.from} → ${m.to}`).join("\n"),
    json: mapping,
    metadata: { files: mapping.length },
  };
};
export default impl;
