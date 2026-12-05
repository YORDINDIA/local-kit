// Secure random generation and entropy estimates. No DOM access at module load.

import type { ToolRunContext } from "../../../core/types";
import { t } from "../../../core/i18n";

export const CHARSETS: Record<string, string> = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
  hex: "0123456789abcdef",
  base64: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
  url: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
  ambiguous: "0O1lI|`'\"",
};

const WORDS = [
  "amber", "anchor", "apple", "arctic", "badge", "basil", "beacon", "birch", "bloom", "brave",
  "brick", "bridge", "bright", "brook", "candle", "cedar", "cliff", "cloud", "coral", "crane",
  "crisp", "dawn", "delta", "dolphin", "drift", "eagle", "ember", "fern", "frost", "garden",
  "glade", "harbor", "hazel", "heron", "island", "ivory", "jade", "juniper", "kite", "lagoon",
  "lantern", "larch", "maple", "marble", "meadow", "mint", "mosaic", "mountain", "nectar", "nimbus",
  "oak", "olive", "orchid", "otter", "pebble", "pepper", "pine", "plateau", "plum", "quartz",
  "quiet", "raven", "reef", "river", "robe", "rose", "sage", "sand", "silver", "sky",
  "slate", "solar", "spruce", "stellar", "stone", "storm", "summit", "sunset", "thistle", "tidal",
  "topaz", "willow", "winter", "zephyr", "zinc", "cobalt", "dusk", "echo", "flint", "grove",
  "hollow", "indigo", "jasmine", "kelp", "lunar", "moss", "north", "onyx", "prairie", "quill",
  "ridge", "saffron", "thicket", "umber", "velvet", "walnut", "willow", "yarrow",
];

export function randomValues(n: number, ctx?: ToolRunContext, locale?: string): Uint8Array {
  if (!globalThis.crypto?.getRandomValues) throw new Error(t("tool.random.noRandom", locale));
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  return crypto.getRandomValues(new Uint8Array(n));
}

/** Rejection sampling avoids modulo bias. */
export function pickChars(length: number, charset: string, ctx?: ToolRunContext, locale?: string): string {
  if (!charset) throw new Error(t("tool.random.noCharset", locale));
  const unique = [...new Set(charset)];
  if (unique.length === 1) return unique[0].repeat(length);
  const max = Math.floor(256 / unique.length) * unique.length;
  let out = "";
  while (out.length < length) {
    if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    for (const byte of randomValues(Math.min(4096, (length - out.length) * 3), ctx, locale)) {
      if (byte >= max) continue;
      out += unique[byte % unique.length];
      if (out.length === length) break;
    }
  }
  return out;
}

export function generatePassword(opts: {
  length: number; lower: boolean; upper: boolean; digits: boolean; symbols: boolean;
  avoidAmbiguous?: boolean; custom?: string;
}, ctx?: ToolRunContext, locale?: string): string {
  let charset = "";
  if (opts.lower) charset += CHARSETS.lowercase;
  if (opts.upper) charset += CHARSETS.uppercase;
  if (opts.digits) charset += CHARSETS.digits;
  if (opts.symbols) charset += CHARSETS.symbols;
  if (opts.custom) charset += opts.custom;
  if (!charset) throw new Error(t("tool.random.noCharset", locale));
  if (opts.avoidAmbiguous) charset = [...charset].filter((c) => !CHARSETS.ambiguous.includes(c)).join("");
  const length = Math.max(4, Math.min(256, opts.length));
  const value = pickChars(length, charset, ctx, locale);
  // Ensure at least one character from each selected class when length allows.
  const classes = [opts.lower && CHARSETS.lowercase, opts.upper && CHARSETS.uppercase, opts.digits && CHARSETS.digits, opts.symbols && CHARSETS.symbols].filter(Boolean) as string[];
  if (length >= classes.length) {
    const chars = [...value];
    classes.forEach((set, i) => {
      if (![...chars].some((c) => set.includes(c))) {
        chars[i] = set[randomValues(1, ctx, locale)[0] % set.length];
      }
    });
    return shuffle(chars.join(""), ctx, locale);
  }
  return value;
}

export function shuffle(text: string, ctx?: ToolRunContext, locale?: string): string {
  const chars = [...text];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomValues(1, ctx, locale)[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function generatePassphrase(opts: { words: number; separator: string; capitalize?: boolean; digit?: boolean }, ctx?: ToolRunContext, locale?: string): string {
  const count = Math.max(2, Math.min(20, opts.words));
  const chosen: string[] = [];
  for (let i = 0; i < count; i++) {
    const idx = randomValues(1, ctx, locale)[0] % WORDS.length;
    let word = WORDS[idx];
    if (opts.capitalize) word = word[0].toUpperCase() + word.slice(1);
    if (opts.digit) word += String(randomValues(1, ctx, locale)[0] % 10);
    chosen.push(word);
  }
  return chosen.join(opts.separator || "-");
}

export function entropyBits(length: number, pool: number): number {
  return pool > 0 ? Math.round(length * Math.log2(pool) * 10) / 10 : 0;
}

export function strengthLabel(bits: number, locale?: string): string {
  if (bits < 40) return t("tool.random.strengthWeak", locale);
  if (bits < 60) return t("tool.random.strengthFair", locale);
  if (bits < 80) return t("tool.random.strengthStrong", locale);
  return t("tool.random.strengthVeryStrong", locale);
}

export function base64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
