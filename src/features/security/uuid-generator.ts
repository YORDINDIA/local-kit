// UUID v4/v7 and Nano ID generation.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { CHARSETS, pickChars, randomValues } from "./helpers/random";

function uuidV4(): string {
  const b = randomValues(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function uuidV7(): string {
  const b = randomValues(16);
  const ms = Date.now();
  b[0] = (ms / 2 ** 40) & 0xff;
  b[1] = (ms / 2 ** 32) & 0xff;
  b[2] = (ms / 2 ** 24) & 0xff;
  b[3] = (ms / 2 ** 16) & 0xff;
  b[4] = (ms / 2 ** 8) & 0xff;
  b[5] = ms & 0xff;
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const kind = String(o.kind ?? "uuid");
  const count = Math.max(1, Math.min(500, Number(o.howMany) || 5));
  const values: string[] = [];
  for (let i = 0; i < count; i++) {
    if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    if (kind === "nanoid") {
      const length = Math.max(1, Math.min(64, Number(o.length) || 21));
      values.push(pickChars(length, String(o.alphabet ?? CHARSETS.url), ctx));
    } else if (String(o.version) === "v7") values.push(uuidV7());
    else values.push(uuidV4());
    ctx.onProgress?.(((i + 1) / count) * 100, `ID ${i + 1}`);
  }
  return {
    text: values.join("\n"),
    json: { kind, values },
    metadata: { count, kind },
  };
};
export default impl;
