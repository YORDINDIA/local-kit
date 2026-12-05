// Canonical generator for passwords, passphrases, strings, secrets, hex,
// Base64 and PINs. `mode` is supplied by the preset per alias.

import type { ToolImplementation, ToolResult } from "../../core/types";
import {
  CHARSETS, base64url, entropyBits, generatePassword, generatePassphrase, pickChars,
  randomValues, strengthLabel,
} from "./helpers/random";
import { t } from "../../core/i18n";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const mode = String(o.mode ?? "password");
  const count = Math.max(1, Math.min(50, Number(o.howMany) || 1));
  const values: string[] = [];

  if (mode === "passphrase") {
    const words = Math.max(2, Math.min(20, Number(o.words) || 4));
    const pool = 100; // curated list size used for the entropy estimate
    for (let i = 0; i < count; i++) values.push(generatePassphrase({
      words,
      separator: String(o.separator ?? "-"),
      capitalize: o.capitalize === true,
      digit: o.addDigit === true,
    }, ctx, input.locale));
    const bits = entropyBits(words, pool);
    return {
      text: values.join("\n"),
      json: { mode, values, entropyBits: bits, strength: strengthLabel(bits, input.locale), words },
      metadata: { count, mode, entropyBits: bits, strength: strengthLabel(bits, input.locale) },
    };
  }

  if (mode === "pin") {
    const length = Math.max(3, Math.min(16, Number(o.length) || 6));
    for (let i = 0; i < count; i++) values.push(pickChars(length, CHARSETS.digits, ctx, input.locale));
    const bits = entropyBits(length, 10);
    return {
      text: values.join("\n"),
      json: { mode, values, entropyBits: bits, strength: strengthLabel(bits, input.locale) },
      metadata: { count, mode, entropyBits: bits, strength: strengthLabel(bits, input.locale) },
    };
  }

  if (mode === "hex" || mode === "secret" || mode === "base64" || mode === "string") {
    const bytes = Math.max(1, Math.min(128, Number(o.bytes) || 32));
    const pool = mode === "hex" ? 16 : 64;
    for (let i = 0; i < count; i++) {
      const raw = randomValues(bytes, ctx, input.locale);
      if (mode === "hex") values.push([...raw].map((b) => b.toString(16).padStart(2, "0")).join(""));
      else if (mode === "base64") values.push(base64url(raw));
      else if (mode === "secret") {
        const encoding = String(o.encoding ?? "base64url");
        values.push(encoding === "hex" ? [...raw].map((b) => b.toString(16).padStart(2, "0")).join("") : btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
      } else values.push(pickChars(Math.max(8, Number(o.length) || bytes * 2), String(o.charset ?? CHARSETS.url), ctx, input.locale));
    }
    const bits = mode === "hex" ? entropyBits(bytes * 2, 16) : entropyBits(bytes, 256);
    return {
      text: values.join("\n"),
      json: { mode, values, entropyBits: bits, strength: strengthLabel(bits, input.locale), bytes },
      metadata: { count, mode, entropyBits: bits, strength: strengthLabel(bits, input.locale) },
    };
  }

  const length = Math.max(4, Math.min(256, Number(o.length) || 20));
  const lower = o.lower !== false;
  const upper = o.upper !== false;
  const digits = o.digits !== false;
  const symbols = o.symbols === true;
  const poolSize = (lower ? 26 : 0) + (upper ? 26 : 0) + (digits ? 10 : 0) + (symbols ? 28 : 0);
  for (let i = 0; i < count; i++) values.push(generatePassword({
    length, lower, upper, digits, symbols,
    avoidAmbiguous: o.avoidAmbiguous === true,
    custom: String(o.customCharset ?? ""),
  }, ctx, input.locale));
  const bits = entropyBits(length, poolSize);
  return {
    text: values.join("\n"),
    json: { mode: "password", values, entropyBits: bits, strength: strengthLabel(bits, input.locale) },
    metadata: { count, mode: "password", entropyBits: bits, strength: strengthLabel(bits, input.locale) },
    notice: t("tool.random.generatedNotice", input.locale),
  };
};
export default impl;
