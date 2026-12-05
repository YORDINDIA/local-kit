// EXIF inspection and removal. `mode:remove` uses exif-remover alias.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { t } from "../../core/i18n";
import { readExif, stripMetadata } from "./helpers/exif";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const locale = input.locale;
  const files = input.files ?? [];
  if (!files.length) throw new Error(t("tool.exif.dropImage", locale));
  const file = files[0];
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const mode = String((input.options as Record<string, unknown> | undefined)?.mode ?? "view");

  const data = await readExif(bytes);
  const entries = Object.entries(data);
  const emptyRow = `| ${t("tool.exif.noneField", locale)} | ${t("tool.exif.noFields", locale)} |`;
  const table = `| ${t("tool.exif.field", locale)} | ${t("tool.exif.value", locale)} |\n| --- | --- |\n${entries.map(([k, v]) => `| ${k} | ${String(v)} |`).join("\n") || emptyRow}`;

  if (mode === "remove") {
    const result = await stripMetadata(file, bytes, ctx);
    return {
      files: [{ name: `clean-${file.name.replace(/\.[^.]+$/, "")}.${result.blob.type === "image/png" ? "png" : file.name.split(".").pop()}`, blob: result.blob }],
      text: t("tool.exif.removed", locale, { method: result.method }),
      json: { removedFields: entries.length, method: result.method },
      metadata: { fields: entries.length, removed: result.removed },
      notice: result.method.startsWith("JPEG") || result.method.startsWith("PNG")
        ? t("tool.exif.containerRewritten", locale)
        : t("tool.exif.reencoded", locale),
    };
  }

  const gpsKeys = entries.filter(([k]) => /gps|latitude|longitude/i.test(k));
  return {
    text: table,
    json: data,
    metadata: { fields: entries.length, hasGps: gpsKeys.length > 0 },
    notice: gpsKeys.length ? t("tool.exif.location", locale) : undefined,
  };
};
export default impl;
