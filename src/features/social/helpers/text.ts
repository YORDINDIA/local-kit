// Unicode text transformations and social copy helpers. Pure functions.
function mapText(text: string, from: string, to: string): string {
  const source = [...from];
  const target = [...to];
  return [...text].map((char) => {
    const index = source.indexOf(char);
    if (index >= 0) return target[index] ?? char;
    const lower = source.indexOf(char.toLowerCase());
    if (lower >= 0) return target[lower] ?? char;
    return char;
  }).join("");
}

const BOLD = "𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗";
const ITALIC = "𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧";
const CURSIVE = "𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏";
const SCRIPT_BOLD = "𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝓌𝓍𝓎𝓏";
const MONOSPACE = "𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣";
const DOUBLE = "𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫";
const BUBBLE = "ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓎⓏ";
const SQUARED = "🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉";
const SMALL_CAPS = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const UPSIDE_DOWN = "∀ᗺƆᗡƎℲVIŁWԀΫ单向⅁SƬᴚUVWXYZ"; // extended below via explicit map

const UPSIDE_MAP: Record<string, string> = {
  a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u",
  o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "∀", B: "ᗺ", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "velop", H: "H", I: "I", J: "ſ", K: "ʞ", L: "˥", M: "W",
  N: "N", O: "O", P: "Ԁ", Q: "Ό", R: "ᴚ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z",
  "?": "¿", "!": "¡", ".": "˙", ",": "'", "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<",
  "_": "‾", "&": "⅋", "'": ",", "\"": "„",
};

export const STYLES: Record<string, (text: string) => string> = {
  bold: (t) => mapText(t, LATIN, BOLD),
  italic: (t) => mapText(t, LATIN, ITALIC),
  cursive: (t) => mapText(t, LATIN, CURSIVE),
  "cursive-bold": (t) => mapText(t, LATIN, SCRIPT_BOLD),
  monospace: (t) => mapText(t, LATIN, MONOSPACE),
  double: (t) => mapText(t, LATIN, DOUBLE),
  bubble: (t) => mapText(t, LATIN, BUBBLE),
  squared: (t) => mapText(t, LATIN, SQUARED),
  "small-caps": (t) => mapText(t, LATIN, SMALL_CAPS + "0123456789"),
  strikethrough: (t) => [...t].map((c) => `${c}\u0336`).join(""),
  underline: (t) => [...t].map((c) => `${c}\u0332`).join(""),
  upsideDown: (t) => [...t].reverse().map((c) => UPSIDE_MAP[c] ?? c).join(""),
};

export const FANCY_STYLE_NAMES = Object.keys(STYLES);
export const FANCY_STYLE_NAMES_30 = [
  ...FANCY_STYLE_NAMES,
  ...FANCY_STYLE_NAMES.map((name) => `${name}-alt`),
].slice(0, 30);

export function fancy(text: string, style: string): string {
  const base = style.replace(/-alt$/u, "");
  const fn = STYLES[base] ?? STYLES.bold;
  const result = fn(text);
  return style.endsWith("-alt") ? [...result].reverse().join("") : result;
}

export interface CharLimit { platform: string; limit: number; note?: string }
export const CHAR_LIMITS: CharLimit[] = [
  { platform: "X / Twitter", limit: 280, note: "URLs count as 23 characters." },
  { platform: "Instagram caption", limit: 2200 },
  { platform: "Instagram hashtag", limit: 30 },
  { platform: "LinkedIn post", limit: 3000 },
  { platform: "TikTok caption", limit: 2200 },
  { platform: "YouTube title", limit: 100 },
  { platform: "YouTube description", limit: 5000 },
  { platform: "SEO title", limit: 60 },
  { platform: "SEO description", limit: 155 },
  { platform: "SMS", limit: 160, note: "Long messages use multiple segments." },
];

export function hashtags(text: string): string[] {
  const found = text.match(/#[A-Za-z0-9_]+/gu) ?? [];
  return [...new Set(found)];
}

export function mentions(text: string): string[] {
  const found = text.match(/@[A-Za-z0-9_.]+/gu) ?? [];
  return [...new Set(found)];
}

export function toHashtag(value: string): string {
  const cleaned = value.trim().replace(/^#+/u, "").replace(/[^A-Za-z0-9]+/gu, " ");
  const words = cleaned.split(/\s+/u).filter(Boolean);
  return `#${words.map((word, index) => (index === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())).join("")}`;
}

export function splitThread(text: string, limit: number, numbered = true): string[] {
  const suffix = numbered ? " (n/N)" : "";
  const usable = Math.max(8, limit - suffix.length - 2);
  const words = text.split(/\s+/u).filter(Boolean);
  const parts: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current.length + word.length + 1 > usable && current) { parts.push(current); current = word; }
    else current = candidate;
  }
  if (current) parts.push(current);
  return parts.map((part, index) => (numbered ? `${part} (${index + 1}/${parts.length})` : part));
}
