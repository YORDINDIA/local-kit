// Shared developer-tool logic. Excluded from the impl manifest (helpers/ directory).
// No top-level DOM access: all code here runs in a Web Worker.
import YAML from "yaml";
import { format as formatSql } from "sql-formatter";
import type { ToolResult, ToolRunContext, ToolRunInput } from "../../../core/types";
import {
  bopt, check, diffLines, diffToHtml, diffToText, escapeHtml, nopt, opt, output,
  requiredText, sanitizeHtml, sopt, secondText, tick, toLines, TEXT_TOOLS, runTextTool,
} from "../../text/helpers/shared";
import { csvText, DATA_TOOLS, delimiterOf, inserts, parseCsv, parseJsonOrThrow, runDataTool, sqlIdentifier } from "../../data/helpers/shared";

export type ToolFn = (input: ToolRunInput, context: ToolRunContext) => Promise<ToolResult>;

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function utf8(text: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new TextEncoder().encode(text));
}

function fromBytes(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function base64encode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64decode(value: string): Uint8Array {
  const clean = value.replace(/\s/g, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 !== 0) throw new Error("Invalid Base64: bad characters or length.");
  const binary = atob(clean);
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32encode(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += "=";
  return out;
}

function base32decode(value: string): Uint8Array {
  const clean = value.toUpperCase().replace(/=+$/, "").replace(/\s/g, "");
  const bytes: number[] = [];
  let bits = 0, acc = 0;
  for (const ch of clean) {
    const index = BASE32_ALPHABET.indexOf(ch);
    if (index < 0) throw new Error(`Invalid Base32 character "${ch}".`);
    acc = (acc << 5) | index;
    bits += 5;
    if (bits >= 8) { bytes.push((acc >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Uint8Array.from(bytes);
}

function queryOf(input: ToolRunInput): string {
  const query = sopt(input, "query", "");
  return query || (typeof input.text === "string" ? input.text.trim() : "");
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* ------------------------------------------------------------------ */
/* Static reference tables                                             */
/* ------------------------------------------------------------------ */

const HTTP_STATUS: Array<[number, string, string]> = [
  [100, "Continue", "Server may expect more request headers."],
  [101, "Switching Protocols", "Protocol switch accepted."],
  [200, "OK", "Request succeeded."],
  [201, "Created", "New resource created."],
  [202, "Accepted", "Request accepted for processing."],
  [204, "No Content", "Success with no response body."],
  [206, "Partial Content", "Range request fulfilled."],
  [301, "Moved Permanently", "Resource has a new permanent URL."],
  [302, "Found", "Temporary redirect."],
  [304, "Not Modified", "Cached copy is still current."],
  [307, "Temporary Redirect", "Redirect preserves the method."],
  [308, "Permanent Redirect", "Redirect preserves the method permanently."],
  [400, "Bad Request", "Malformed request."],
  [401, "Unauthorized", "Authentication required."],
  [403, "Forbidden", "Access denied."],
  [404, "Not Found", "Resource does not exist."],
  [405, "Method Not Allowed", "Method not supported for this resource."],
  [409, "Conflict", "Request conflicts with current state."],
  [410, "Gone", "Resource is permanently removed."],
  [415, "Unsupported Media Type", "Payload type not supported."],
  [418, "I'm a teapot", "April Fools' joke status."],
  [422, "Unprocessable Entity", "Syntax is fine but validation failed."],
  [429, "Too Many Requests", "Rate limit exceeded."],
  [500, "Internal Server Error", "Unexpected server failure."],
  [501, "Not Implemented", "Server does not support the method."],
  [502, "Bad Gateway", "Upstream gateway error."],
  [503, "Service Unavailable", "Server temporarily unavailable."],
  [504, "Gateway Timeout", "Upstream did not respond in time."],
];

const MIME: Record<string, string> = {
  txt: "text/plain", html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript",
  mjs: "text/javascript", json: "application/json", xml: "application/xml", csv: "text/csv",
  md: "text/markdown", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon", pdf: "application/pdf",
  zip: "application/zip", gz: "application/gzip", mp3: "audio/mpeg", wav: "audio/wav",
  mp4: "video/mp4", webm: "video/webm", woff2: "font/woff2", ttf: "font/ttf", wasm: "application/wasm",
};

const HEADERS: Record<string, string> = {
  "Accept": "Content types the client can handle.",
  "Accept-Encoding": "Compression algorithms the client supports.",
  "Authorization": "Credentials for authenticated requests.",
  "Cache-Control": "Caching directives for requests and responses.",
  "Content-Type": "Media type of the request body.",
  "Cookie": "Stored cookies sent with the request.",
  "ETag": "Version identifier for cache validation.",
  "Host": "Target host and port (HTTP/1.1 required).",
  "If-None-Match": "Conditional request using an ETag.",
  "Origin": "Origin that initiated the request.",
  "Referer": "Previous page URL.",
  "Set-Cookie": "Server instruction to store a cookie.",
  "User-Agent": "Client application identity.",
  "X-Request-ID": "Correlation identifier for tracing.",
};

const GIT_COMMANDS: Array<[string, string]> = [
  ["git status", "Show working tree and staged changes."],
  ["git add .", "Stage all changes in the current directory."],
  ["git commit -m \"message\"", "Commit staged changes with a message."],
  ["git switch -c feature/name", "Create and switch to a new branch."],
  ["git merge main", "Merge main into the current branch."],
  ["git rebase main", "Reapply current commits on top of main."],
  ["git log --oneline --graph", "Compact commit history with branch graph."],
  ["git restore --staged file", "Unstage a file without changing its contents."],
  ["git restore file", "Discard unstaged changes to a file."],
  ["git reset --soft HEAD~1", "Undo the last commit and keep changes staged."],
  ["git revert HEAD", "Create a new commit that undoes the last commit."],
  ["git stash", "Save uncommitted changes for later."],
  ["git cherry-pick <sha>", "Apply a commit from another branch."],
  ["git push -u origin <branch>", "Push a branch and set upstream tracking."],
  ["git remote -v", "List configured remotes."],
];

const GITIGNORE_TEMPLATES: Record<string, string[]> = {
  Node: ["node_modules/", "dist/", ".env", "*.log", ".npm/"],
  Python: ["__pycache__/", "*.py[cod]", ".venv/", "*.egg-info/", ".pytest_cache/"],
  Go: ["bin/", "*.exe", "*.test", "vendor/", "coverage.out"],
  Rust: ["target/", "Cargo.lock", "*.rs.bk"],
  Next: [".next/", "out/", ".env*.local", "next-env.d.ts"],
  IDE: [".idea/", ".vscode/", "*.swp", "*.iml"],
  OS: [".DS_Store", "Thumbs.db", "desktop.ini"],
};

/* ------------------------------------------------------------------ */
/* Encoding helpers                                                    */
/* ------------------------------------------------------------------ */

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....",
  I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.",
  Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", ".": ".-.-.-",
  ",": "--..--", "?": "..--..", "!": "-.-.--", "/": "-..-.", "'": ".----.",
  ":": "---...", "(": "-.--.", ")": "-.--.-", "&": ".-...", "=": "-...-", "+": ".-.-.",
  "-": "-....-", "_": "..--.-", "\"": ".-..-.", "$": "...-..-", "@": ".--.-.",
};

function toMorse(text: string): string {
  return text.toUpperCase().split(" ").map((word) => Array.from(word, (ch) => MORSE[ch] ?? "").filter(Boolean).join(" ")).join(" / ");
}

function fromMorse(code: string): string {
  const reverse = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  return code.split(" / ").map((word) => word.split(/\s+/).filter(Boolean).map((token) => reverse[token] ?? "?").join("")).join(" ");
}

/* ------------------------------------------------------------------ */
/* JWT                                                                 */
/* ------------------------------------------------------------------ */

function jwtParts(token: string): { header: string; payload: string; signature: string } {
  const parts = token.trim().split(".");
  if (parts.length !== 3) throw new Error("JWT must have three dot-separated parts.");
  return { header: parts[0], payload: parts[1], signature: parts[2] };
}

function decodeJwtPart(part: string): string {
  const normalized = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  try { return fromBytes(base64decode(padded)); }
  catch { throw new Error(`Cannot decode JWT part "${part.slice(0, 12)}...".`); }
}

async function verifyHmac(token: string, secret: string): Promise<{ valid: boolean; reason?: string }> {
  const { header, payload, signature } = jwtParts(token);
  let alg = "HS256";
  try { alg = (JSON.parse(decodeJwtPart(header)) as { alg?: string }).alg ?? "HS256"; } catch { /* keep default */ }
  if (!alg.startsWith("HS")) return { valid: false, reason: `Unsupported signing algorithm "${alg}" for HMAC verification.` };
  const hash = alg === "HS512" ? "SHA-512" : alg === "HS384" ? "SHA-384" : "SHA-256";
  const key = await crypto.subtle.importKey("raw", utf8(secret), { name: "HMAC", hash }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, utf8(`${header}.${payload}`));
  const expected = base64encode(new Uint8Array(signed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return expected === signature ? { valid: true } : { valid: false, reason: "Signature does not match." };
}

/* ------------------------------------------------------------------ */
/* URL / HTTP request helpers                                          */
/* ------------------------------------------------------------------ */

interface RequestSpec { method: string; url: string; headers: Record<string, string>; body: string }

function requestFrom(input: ToolRunInput): RequestSpec {
  const url = sopt(input, "url", "");
  if (!url) throw new Error("A request URL is required.");
  const rawHeaders = input.options?.headers;
  const headers: Record<string, string> = {};
  if (rawHeaders && typeof rawHeaders === "object") {
    for (const [k, v] of Object.entries(rawHeaders as Record<string, unknown>)) headers[k] = String(v);
  } else if (typeof rawHeaders === "string") {
    for (const line of rawHeaders.split(/\r?\n/)) {
      const match = line.match(/^\s*([^:]+):\s*(.*)$/);
      if (match) headers[match[1].trim()] = match[2].trim();
    }
  }
  if (bopt(input, "json", true) && sopt(input, "body", "") && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
    headers["Content-Type"] = "application/json";
  }
  return { method: sopt(input, "method", "GET").toUpperCase(), url, headers, body: sopt(input, "body", "") };
}

function curlCommand(spec: RequestSpec): string {
  const parts = ["curl", `-X ${spec.method}`, `'${spec.url.replace(/'/g, "'\\''")}'`];
  for (const [k, v] of Object.entries(spec.headers)) parts.push(`-H '${k}: ${v}'`);
  if (spec.body) parts.push(`-d '${spec.body.replace(/'/g, "'\\''")}'`);
  return parts.join(" ");
}

function fetchCode(spec: RequestSpec): string {
  const init = [`  method: ${JSON.stringify(spec.method)}`];
  if (Object.keys(spec.headers).length) init.push(`  headers: ${JSON.stringify(spec.headers, null, 2).replace(/\n/g, "\n  ")}`);
  if (spec.body) init.push(`  body: ${JSON.stringify(spec.body)}`);
  return `const response = await fetch(${JSON.stringify(spec.url)}, {\n${init.join(",\n")}\n});\nconst data = await response.json();\nconsole.log(data);`;
}

function axiosCode(spec: RequestSpec): string {
  const config: Record<string, unknown> = { method: spec.method.toLowerCase(), url: spec.url };
  if (Object.keys(spec.headers).length) config.headers = spec.headers;
  if (spec.body) config.data = spec.body;
  return `import axios from "axios";\n\nconst response = await axios(${JSON.stringify(config, null, 2)});\nconsole.log(response.data);`;
}

function httpieCommand(spec: RequestSpec): string {
  const parts = ["http", spec.method.toLowerCase(), spec.url];
  for (const [k, v] of Object.entries(spec.headers)) parts.push(`${k}:${v}`);
  if (spec.body) parts.push(`--raw '${spec.body}'`);
  return parts.join(" ");
}

function parseCurl(command: string): RequestSpec {
  const tokens = command.match(/(?:'[^']*'|"[^"]*"|\S)+/g) ?? [];
  const spec: RequestSpec = { method: "GET", url: "", headers: {}, body: "" };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].replace(/^['"]|['"]$/g, "");
    if (token === "curl") continue;
    if ((token === "-X" || token === "--request") && tokens[i + 1]) { spec.method = tokens[++i].replace(/^['"]|['"]$/g, ""); continue; }
    if ((token === "-H" || token === "--header") && tokens[i + 1]) {
      const header = tokens[++i].replace(/^['"]|['"]$/g, "");
      const at = header.indexOf(":");
      if (at > 0) spec.headers[header.slice(0, at).trim()] = header.slice(at + 1).trim();
      continue;
    }
    if ((token === "-d" || token === "--data" || token === "--data-raw") && tokens[i + 1]) { spec.body = tokens[++i].replace(/^['"]|['"]$/g, ""); continue; }
    if (/^https?:\/\//i.test(token)) spec.url = token;
  }
  if (!spec.url) throw new Error("No URL found in the cURL command.");
  return spec;
}

/* ------------------------------------------------------------------ */
/* Cron                                                                */
/* ------------------------------------------------------------------ */

interface CronField { raw: string; values: number[] }

function parseCron(expression: string): CronField[] {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error("Cron expression must have exactly five fields.");
  return parts.map((raw, index) => {
    const bounds: Array<[number, number]> = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
    const [low, high] = bounds[index];
    const values = new Set<number>();
    for (const part of raw.split(",")) {
      const stepMatch = part.match(/^(.+)\/(\d+)$/);
      const base = stepMatch ? stepMatch[1] : part;
      const step = stepMatch ? Math.max(1, Number(stepMatch[2])) : 1;
      const range = base === "*" ? [low, high] : base.includes("-") ? base.split("-").map(Number) : [Number(base), Number(base)];
      if (range.some((n) => !Number.isFinite(n))) throw new Error(`Invalid cron field "${part}".`);
      for (let v = range[0]; v <= range[1]; v += step) values.add(v);
    }
    return { raw, values: Array.from(values).sort((a, b) => a - b) };
  });
}

function nextCronRuns(fields: CronField[], count: number): Date[] {
  const [minute, hour, day, month] = fields;
  const runs: Date[] = [];
  const now = new Date();
  const cursor = new Date(Math.ceil(now.getTime() / 60000) * 60000);
  for (let i = 0; i < 120000 && runs.length < count; i++) {
    if (!month.values.includes(cursor.getMonth() + 1)) { cursor.setMinutes(cursor.getMinutes() + 60); cursor.setSeconds(0); continue; }
    if (!day.values.includes(cursor.getDate())) { cursor.setDate(cursor.getDate() + 1); cursor.setHours(0); cursor.setMinutes(0); continue; }
    if (!hour.values.includes(cursor.getHours())) { cursor.setHours(cursor.getHours() + 1); cursor.setMinutes(0); continue; }
    if (!minute.values.includes(cursor.getMinutes())) { cursor.setMinutes(cursor.getMinutes() + 1); continue; }
    runs.push(new Date(cursor.getTime()));
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return runs;
}

/* ------------------------------------------------------------------ */
/* SemVer                                                              */
/* ------------------------------------------------------------------ */

interface SemVer { major: number; minor: number; patch: number; pre: string[]; build: string[] }

function parseSemVer(value: string): SemVer {
  const match = value.trim().replace(/^v/, "").match(/^(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+([\w.-]+))?$/);
  if (!match) throw new Error(`Invalid semantic version "${value}".`);
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre: match[4] ? match[4].split(".") : [], build: match[5] ? match[5].split(".") : [] };
}

function semVerString(v: SemVer): string {
  return `${v.major}.${v.minor}.${v.patch}${v.pre.length ? `-${v.pre.join(".")}` : ""}${v.build.length ? `+${v.build.join(".")}` : ""}`;
}

function compareSemVer(a: SemVer, b: SemVer): number {
  for (const key of ["major", "minor", "patch"] as const) if (a[key] !== b[key]) return a[key] - b[key];
  if (a.pre.length !== b.pre.length) return a.pre.length ? -1 : 1;
  for (let i = 0; i < a.pre.length; i++) {
    const av = a.pre[i], bv = b.pre[i];
    const an = Number(av), bn = Number(bv);
    if (Number.isFinite(an) && Number.isFinite(bn) && an !== bn) return an - bn;
    if (av !== bv) return av < bv ? -1 : 1;
  }
  return 0;
}

function bumpSemVer(v: SemVer, part: string): SemVer {
  const next = { ...v, pre: [], build: [] };
  if (part === "major") { next.major++; next.minor = 0; next.patch = 0; }
  else if (part === "minor") { next.minor++; next.patch = 0; }
  else if (part === "patch") next.patch++;
  else throw new Error(`Unknown bump part "${part}". Use major, minor or patch.`);
  return next;
}

function satisfiesRange(version: SemVer, range: string): boolean {
  const clean = range.trim();
  if (clean === "*" || clean === "") return true;
  if (clean.startsWith("^")) {
    const min = parseSemVer(clean.slice(1));
    return compareSemVer(version, min) >= 0 && version.major === min.major;
  }
  if (clean.startsWith("~")) {
    const min = parseSemVer(clean.slice(1));
    return compareSemVer(version, min) >= 0 && version.major === min.major && version.minor === min.minor;
  }
  const match = clean.match(/^(>=|<=|>|<|=)?\s*(.+)$/);
  if (!match) throw new Error(`Unsupported semver range "${range}".`);
  const target = parseSemVer(match[2]);
  const cmp = compareSemVer(version, target);
  switch (match[1]) {
    case ">=": return cmp >= 0;
    case "<=": return cmp <= 0;
    case ">": return cmp > 0;
    case "<": return cmp < 0;
    default: return cmp === 0;
  }
}

/* ------------------------------------------------------------------ */
/* Network / IP                                                        */
/* ------------------------------------------------------------------ */

function parseIpv4(value: string): number[] | null {
  const parts = value.trim().split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

function ipToInt(ip: number[]): number {
  return ((ip[0] << 24) >>> 0) + (ip[1] << 16) + (ip[2] << 8) + ip[3];
}

function intToIp(value: number): string {
  return [((value >>> 24) & 255), ((value >>> 16) & 255), ((value >>> 8) & 255), value & 255].join(".");
}

function maskFor(prefix: number): number {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

function cidrOf(start: number, end: number): string {
  for (let prefix = 32; prefix >= 0; prefix--) {
    const mask = maskFor(prefix);
    const base = (start & mask) >>> 0;
    if (base === start && ((base | (~mask >>> 0)) >>> 0) >= end) return `${intToIp(base)}/${prefix}`;
  }
  return "0.0.0.0/0";
}

function expandIpv6(value: string): string {
  const [address, prefix] = value.trim().split("/");
  if (!address) throw new Error("IPv6 address is empty.");
  const halves = address.split("::");
  if (halves.length > 2) throw new Error("Invalid IPv6 address: multiple '::' groups.");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (halves.length === 1 && left.length !== 8) throw new Error("Invalid IPv6 address: expected 8 groups.");
  if (halves.length === 2 && missing < 0) throw new Error("Invalid IPv6 address: too many groups.");
  const groups = [...left, ...Array(Math.max(0, missing)).fill("0"), ...right].map((g) => {
    if (!/^[0-9a-fA-F]{1,4}$/.test(g)) throw new Error(`Invalid IPv6 group "${g}".`);
    return parseInt(g, 16).toString(16);
  });
  return { groups, prefix: prefix === undefined ? undefined : Number(prefix) } as unknown as string;
}

function ipv6Parts(value: string): { groups: string[]; prefix?: number } {
  return expandIpv6(value) as unknown as { groups: string[]; prefix?: number };
}

function compressIpv6(groups: string[]): string {
  let bestStart = -1, bestLength = 0;
  for (let i = 0; i < groups.length;) {
    if (groups[i] !== "0") { i++; continue; }
    let j = i;
    while (j < groups.length && groups[j] === "0") j++;
    if (j - i > bestLength) { bestStart = i; bestLength = j - i; }
    i = j;
  }
  if (bestLength < 2) return groups.join(":");
  return `${groups.slice(0, bestStart).join(":")}::${groups.slice(bestStart + bestLength).join(":")}`.replace(/^::|::$/g, (m) => m);
}

/* ------------------------------------------------------------------ */
/* XML helpers                                                         */
/* ------------------------------------------------------------------ */

function xmlWellFormed(xml: string): { valid: boolean; error?: string; index?: number } {
  const stack: string[] = [];
  const tokens = xml.match(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[^>]+>/g) ?? [];
  let cursor = 0;
  for (const token of tokens) {
    const at = xml.indexOf(token, cursor);
    cursor = at + token.length;
    if (token.startsWith("<!--") || token.startsWith("<?") || token.startsWith("<![CDATA[")) continue;
    const close = token.match(/^<\/([^\s>]+)/);
    if (close) {
      const open = stack.pop();
      if (open !== close[1]) return { valid: false, error: `Closing tag </${close[1]}> does not match <${open}>.`, index: at };
      continue;
    }
    const open = token.match(/^<([^\s/>]+)/);
    if (open && !token.endsWith("/>")) stack.push(open[1]);
  }
  if (stack.length) return { valid: false, error: `Unclosed tag <${stack[stack.length - 1]}>.`, index: xml.length };
  return { valid: true };
}

function formatXml(xml: string): string {
  const result: string[] = [];
  let indent = 0;
  const tokens = xml.replace(/>\s*</g, "><").match(/<[^>]+>|[^<]+/g) ?? [];
  for (const token of tokens) {
    if (!token.trim() && !token.startsWith("<")) continue;
    if (/^<\//.test(token)) indent = Math.max(0, indent - 1);
    result.push("  ".repeat(indent) + token.trim());
    if (/^<[^!?/][^>]*[^/]>$/.test(token) && !token.startsWith("<![CDATA[")) indent++;
  }
  return result.join("\n");
}

/* ------------------------------------------------------------------ */
/* Tools                                                               */
/* ------------------------------------------------------------------ */

const T: Record<string, ToolFn> = {};

T["regex-tester"] = async (input, ctx) => {
  const source = sopt(input, "pattern", "");
  if (!source) throw new Error("A regex pattern is required.");
  const flags = sopt(input, "flags", "g").replace(/[^dgimsuvy]/g, "");
  let re: RegExp;
  try { re = new RegExp(source, flags); } catch (err) { throw new Error(`Invalid regular expression: ${(err as Error).message}`); }
  const text = requiredText(input);
  const matches: Array<{ index: number; match: string; groups: string[] }> = [];
  const global = re.flags.includes("g") || re.flags.includes("y");
  const scan = global ? re : new RegExp(re.source, re.flags.includes("i") ? `${re.flags}g` : `${re.flags}g`);
  let m: RegExpExecArray | null;
  let guard = 0;
  while ((m = scan.exec(text)) && guard++ < 10000) {
    tick(ctx, guard, Math.max(guard, 1), "Matching");
    matches.push({ index: m.index, match: m[0], groups: m.slice(1) });
    if (!global) break;
    if (m[0] === "") scan.lastIndex++;
  }
  const replacement = sopt(input, "replacement", "");
  const replaced = replacement ? text.replace(re, replacement) : undefined;
  return {
    text: matches.map((x) => `${x.index}: ${x.match}`).join("\n") || "No matches.",
    json: { matches, replaced, pattern: source, flags: re.flags },
    preview: { kind: "code", data: replaced ?? matches.map((x) => x.match).join("\n") },
    metadata: { matches: matches.length },
  };
};

T["regex-library"] = async (input, ctx) => {
  const patterns: Record<string, { pattern: string; flags: string; description: string }> = {
    email: { pattern: "[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.\\p{L}{2,}", flags: "gu", description: "Email address" },
    url: { pattern: "https?:\\/\\/[^\\s<>\"']+", flags: "gi", description: "HTTP(S) URL" },
    ipv4: { pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", flags: "g", description: "IPv4 address" },
    date: { pattern: "\\b\\d{4}-\\d{2}-\\d{2}\\b", flags: "g", description: "ISO date" },
    hexColor: { pattern: "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\b", flags: "g", description: "Hex colour" },
    semver: { pattern: "\\bv?\\d+\\.\\d+\\.\\d+(?:-[\\w.-]+)?\\b", flags: "g", description: "Semantic version" },
    slug: { pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", flags: "", description: "URL slug" },
    hashtag: { pattern: "#[\\p{L}\\p{N}_]+", flags: "gu", description: "Hashtag" },
    uuid: { pattern: "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}", flags: "g", description: "UUID" },
  };
  const query = queryOf(input).toLowerCase();
  const all = Object.entries(patterns);
  const filtered = all.filter(([key, value]) => !query || key.toLowerCase().includes(query) || value.description.toLowerCase().includes(query));
  const selected = filtered.length ? filtered : all;
  const text = selected.map(([key, value]) => `${key} (/${value.pattern}/${value.flags}) — ${value.description}`).join("\n");
  tick(ctx, selected.length, Math.max(selected.length, 1), "Filtering");
  return output(text, { json: Object.fromEntries(selected), metadata: { patterns: selected.length } });
};

T["diff-checker"] = async (input, ctx) => {
  const rows = diffLines(requiredText(input), secondText(input));
  const mode = sopt(input, "mode", "lines");
  const text = mode === "characters" ? rows.map((r) => `${r.type === "add" ? "+" : r.type === "remove" ? "-" : " "} ${r.text}`).join("\n") : diffToText(rows);
  return { text, html: diffToHtml(rows), preview: { kind: "diff", data: text }, metadata: { added: rows.filter((r) => r.type === "add").length, removed: rows.filter((r) => r.type === "remove").length } };
};

T["jwt-decoder"] = async (input, ctx) => {
  const token = requiredText(input).trim();
  const parts = jwtParts(token);
  let header: unknown, payload: unknown;
  try { header = JSON.parse(decodeJwtPart(parts.header)); } catch (err) { throw new Error(`Invalid JWT header: ${(err as Error).message}`); }
  try { payload = JSON.parse(decodeJwtPart(parts.payload)); } catch (err) { throw new Error(`Invalid JWT payload: ${(err as Error).message}`); }
  const secret = sopt(input, "secret", "");
  const verification = secret ? await verifyHmac(token, secret) : null;
  const claims = payload as Record<string, unknown>;
  const expires = typeof claims.exp === "number" ? new Date(claims.exp * 1000) : null;
  const expired = expires ? expires.getTime() < Date.now() : null;
  tick(ctx, token.length, Math.max(token.length, 1), "Decoding");
  const data = { header, payload, signature: parts.signature, verification, expiresAt: expires?.toISOString() ?? null, expired };
  const text = JSON.stringify(data, null, 2);
  return output(text, { json: data, preview: { kind: "code", data: text } });
};

T["base64"] = async (input, ctx) => {
  const encoded = base64encode(utf8(requiredText(input)));
  tick(ctx, encoded.length, Math.max(encoded.length, 1), "Encoding");
  return output(bopt(input, "dataUrl", false) ? `data:text/plain;base64,${encoded}` : encoded);
};

T["base64-decode"] = async (input, ctx) => {
  const value = requiredText(input).trim().replace(/^data:[^,]+,/, "");
  const bytes = base64decode(value);
  tick(ctx, bytes.length, Math.max(bytes.length, 1), "Decoding");
  return output(fromBytes(bytes));
};

T["url-encoder"] = async (input) => output(sopt(input, "mode", "component") === "uri" ? encodeURI(requiredText(input)) : encodeURIComponent(requiredText(input)));

T["url-decoder"] = async (input) => {
  try { return output(sopt(input, "mode", "component") === "uri" ? decodeURI(requiredText(input)) : decodeURIComponent(requiredText(input))); }
  catch (err) { throw new Error(`Invalid percent-encoding: ${(err as Error).message}`); }
};

T["html-entities"] = async (input) => output(requiredText(input).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"));

T["html-decode"] = async (input, ctx) => {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–" };
  let text = requiredText(input)
    .replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (_, code: string) => {
      if (code.startsWith("#x")) return String.fromCodePoint(parseInt(code.slice(2), 16));
      if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
      return named[code] ?? `&${code};`;
    });
  tick(ctx, text.length, Math.max(text.length, 1), "Decoding");
  return output(text);
};

T["nanoid-generator"] = async (input, ctx) => {
  const length = Math.max(1, Math.min(256, nopt(input, "length", 21)));
  const alphabet = sopt(input, "alphabet", "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-");
  if (!alphabet) throw new Error("The alphabet must not be empty.");
  const count = Math.max(1, Math.min(1000, nopt(input, "count", 1)));
  const random = new Uint32Array(length * count);
  crypto.getRandomValues(random);
  const ids: string[] = [];
  for (let n = 0; n < count; n++) {
    tick(ctx, n, count, "Generating");
    let id = "";
    for (let i = 0; i < length; i++) id += alphabet[random[n * length + i] % alphabet.length];
    ids.push(id);
  }
  return output(ids.join("\n"), { json: ids, metadata: { count, length } });
};

T["timestamp-converter"] = async (input, ctx) => {
  const raw = requiredText(input).trim();
  let date: Date;
  if (/^-?\d+$/.test(raw)) {
    const value = Number(raw);
    const ms = Math.abs(value) >= 1e11 ? value : value * 1000;
    date = new Date(ms);
  } else {
    date = new Date(raw);
  }
  if (Number.isNaN(date.getTime())) throw new Error(`Cannot parse timestamp "${raw}".`);
  tick(ctx, 1, 1, "Converting");
  const data = { iso: date.toISOString(), unixSeconds: Math.floor(date.getTime() / 1000), unixMilliseconds: date.getTime(), utc: date.toUTCString(), local: date.toString() };
  const text = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
  return output(text, { json: data, metadata: { valid: 1 } });
};

T["unix-timestamp"] = async (input, ctx) => {
  const raw = requiredText(input).trim();
  const date = raw ? /^-?\d+$/.test(raw) ? new Date(Number(raw) >= 1e11 ? Number(raw) : Number(raw) * 1000) : new Date(raw) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error(`Cannot parse timestamp "${raw}".`);
  tick(ctx, 1, 1, "Converting");
  const data = { seconds: Math.floor(date.getTime() / 1000), milliseconds: date.getTime(), iso: date.toISOString() };
  return output(`${data.seconds}\n${data.milliseconds}\n${data.iso}`, { json: data });
};

T["sql-formatter"] = async (input, ctx) => {
  const sql = requiredText(input);
  const language = sopt(input, "language", "sql");
  let formatted: string;
  try { formatted = formatSql(sql, { language: language as Parameters<typeof formatSql>[1] extends { language?: infer L } ? NonNullable<L> : never }); }
  catch (err) { throw new Error(`SQL formatting failed: ${(err as Error).message}`); }
  tick(ctx, formatted.length, Math.max(formatted.length, 1), "Formatting");
  return output(formatted, { preview: { kind: "code", data: formatted } });
};

T["sql-minifier"] = async (input, ctx) => {
  const sql = requiredText(input);
  // Preserve string literals and comments while collapsing whitespace elsewhere.
  const parts = sql.split(/('(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\/)/g);
  const text = parts.map((part, i) => {
    if (i % 2 === 1) return part;
    if (part.trimStart().startsWith("--") || part.trimStart().startsWith("/*")) return "";
    return part.replace(/\s+/g, " ");
  }).join("").trim();
  tick(ctx, sql.length, Math.max(sql.length, 1), "Minifying");
  return output(text);
};

T["yaml-formatter"] = async (input, ctx) => {
  const text = requiredText(input);
  try {
    const value = YAML.parse(text);
    if (value === undefined) throw new Error("YAML input is empty.");
    const formatted = sopt(input, "as", "yaml") === "json" ? JSON.stringify(value, null, nopt(input, "indent", 2)) : YAML.stringify(value, { indent: nopt(input, "indent", 2) });
    tick(ctx, formatted.length, Math.max(formatted.length, 1), "Formatting");
    return output(formatted, { preview: { kind: "code", data: formatted } });
  } catch (err) { throw new Error(`Invalid YAML: ${(err as Error).message}`); }
};

T["xml-formatter"] = async (input, ctx) => {
  const xml = requiredText(input);
  const checkResult = xmlWellFormed(xml);
  if (!checkResult.valid) throw new Error(`Invalid XML: ${checkResult.error}`);
  const mode = sopt(input, "mode", "pretty");
  const text = mode === "minify" ? xml.replace(/>\s+</g, "><").replace(/\s+/g, " ").replace(/> </g, "><").trim() : formatXml(xml);
  tick(ctx, text.length, Math.max(text.length, 1), "Formatting");
  return output(text, { preview: { kind: "code", data: text } });
};

T["xml-validator"] = async (input, ctx) => {
  const result = xmlWellFormed(requiredText(input));
  tick(ctx, 1, 1, "Validating");
  if (!result.valid) return { text: `Invalid XML: ${result.error}`, json: { valid: false, error: result.error, index: result.index }, metadata: { valid: 0 } };
  return { text: "XML is well-formed.", json: { valid: true }, metadata: { valid: 1 } };
};

T["cron-helper"] = async (input, ctx) => {
  const expression = requiredText(input);
  const fields = parseCron(expression);
  const names = ["minute", "hour", "day of month", "month", "day of week"];
  const description = fields.map((f, i) => `${names[i]}: ${f.raw}`).join("\n");
  const count = Math.max(1, Math.min(20, nopt(input, "count", 5)));
  const runs = nextCronRuns(fields, count);
  tick(ctx, runs.length, Math.max(runs.length, 1), "Computing runs");
  const text = `${description}\n\nNext runs:\n${runs.map((d) => d.toISOString()).join("\n")}`;
  return output(text, { json: { fields: fields.map((f, i) => ({ name: names[i], raw: f.raw, values: f.values })), nextRuns: runs.map((d) => d.toISOString()) } });
};

T["http-status"] = async (input, ctx) => {
  const query = queryOf(input).toLowerCase();
  const filtered = HTTP_STATUS.filter(([code, name]) => !query || String(code) === query || name.toLowerCase().includes(query));
  const rows = filtered.length ? filtered : HTTP_STATUS;
  tick(ctx, rows.length, Math.max(rows.length, 1), "Filtering");
  const text = rows.map(([code, name, usage]) => `${code} ${name} — ${usage}`).join("\n");
  return output(text, { json: rows.map(([code, name, usage]) => ({ code, name, usage })), preview: { kind: "table", data: rows } });
};

T["mime-lookup"] = async (input, ctx) => {
  const query = requiredText(input).trim().toLowerCase();
  const byExtension = Object.entries(MIME).filter(([ext, mime]) => ext === query || mime === query || mime.includes(query));
  const text = byExtension.map(([ext, mime]) => `${ext}: ${mime}`).join("\n") || "No MIME type found.";
  tick(ctx, byExtension.length, Math.max(byExtension.length, 1), "Looking up");
  return output(text, { json: Object.fromEntries(byExtension) });
};

T["user-agent"] = async (input, ctx) => {
  const ua = requiredText(input);
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Unknown";
  const os = /Windows NT/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const engine = /AppleWebKit/.test(ua) ? "WebKit/Blink" : /Gecko/.test(ua) ? "Gecko" : "Unknown";
  const version = ua.match(/(?:Chrome|Firefox|Version|Edg|OPR)\/([\d.]+)/)?.[1] ?? "unknown";
  tick(ctx, ua.length, Math.max(ua.length, 1), "Parsing");
  const data = { browser, version, os, engine, mobile: /Mobile|Android|iPhone/.test(ua), raw: ua };
  const text = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
  return output(text, { json: data });
};

T["browser-info"] = async (input, ctx) => {
  const globalScope = globalThis as unknown as {
    navigator?: { userAgent?: string; language?: string; languages?: string[]; platform?: string; hardwareConcurrency?: number; deviceMemory?: number; maxTouchPoints?: number };
    screen?: { width: number; height: number; colorDepth: number; pixelDepth: number };
    window?: { innerWidth: number; innerHeight: number; devicePixelRatio: number; matchMedia?: (q: string) => { matches: boolean } };
  };
  const nav = globalScope.navigator ?? {};
  const screen = globalScope.screen;
  const win = globalScope.window;
  const data = {
    userAgent: nav.userAgent ?? "unavailable in worker",
    language: nav.language ?? "unknown",
    languages: nav.languages ?? [],
    platform: nav.platform ?? "unavailable",
    hardwareConcurrency: nav.hardwareConcurrency ?? null,
    deviceMemory: nav.deviceMemory ?? null,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    screen: screen ? { width: screen.width, height: screen.height, colorDepth: screen.colorDepth } : null,
    viewport: win ? { width: win.innerWidth, height: win.innerHeight, devicePixelRatio: win.devicePixelRatio } : null,
    prefersDark: win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? null,
    reducedMotion: win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? null,
  };
  tick(ctx, 1, 1, "Reading capabilities");
  const text = JSON.stringify(data, null, 2);
  return output(text, { json: data, notice: win ? undefined : "Screen and viewport values are unavailable in the Web Worker; only navigator data is shown." });
};

T["keyboard-tester"] = async (input, ctx) => {
  const shortcuts: Array<[string, string]> = [
    ["Cmd/Ctrl + Enter", "Run the current tool."],
    ["Cmd/Ctrl + S", "Download the current result."],
    ["Cmd/Ctrl + Shift + C", "Copy the result."],
    ["Cmd/Ctrl + K", "Open the command palette."],
    ["Esc", "Cancel a running tool."],
  ];
  const event = input.handoff as { key?: string; code?: string; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean } | undefined;
  const data = {
    event: event ? { key: event.key ?? "", code: event.code ?? "", ctrl: Boolean(event.ctrlKey), meta: Boolean(event.metaKey), shift: Boolean(event.shiftKey), alt: Boolean(event.altKey) } : null,
    shortcuts: shortcuts.map(([keys, action]) => ({ keys, action })),
  };
  tick(ctx, 1, 1, "Reading events");
  const text = data.event ? `Key: ${data.event.key}\nCode: ${data.event.code}\nModifiers: Ctrl ${data.event.ctrl}, Meta ${data.event.meta}, Shift ${data.event.shift}, Alt ${data.event.alt}` : shortcuts.map(([k, v]) => `${k}: ${v}`).join("\n");
  return output(text, { json: data, notice: data.event ? undefined : "Use the Key Inspector surface to capture a keypress." });
};

function encodeTool(id: string, direction: "encode" | "decode"): ToolFn {
  return async (input, ctx) => {
    const text = requiredText(input);
    let result: string;
    if (id === "hex-encoder" || id === "hex-decoder") {
      const encode = id === "hex-encoder";
      const clean = text.replace(/[\s:]/g, "");
      if (encode) result = hex(utf8(text));
      else {
        if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length % 2 !== 0) throw new Error("Invalid hex: use pairs of hexadecimal digits.");
        result = fromBytes(Uint8Array.from(clean.match(/../g) ?? [], (b) => parseInt(b, 16)));
      }
    } else if (id === "binary-converter" || id === "ascii-converter" || id === "octal-converter") {
      const encode = direction === "encode";
      const radix = id === "binary-converter" ? 2 : id === "octal-converter" ? 8 : 10;
      const width = id === "binary-converter" ? 8 : 0;
      if (encode) result = Array.from(utf8(text), (b) => b.toString(radix).padStart(width, "0")).join(" ");
      else {
        const parts = text.split(/[\s,]+/).filter(Boolean);
        const bytes = parts.map((p) => { const n = parseInt(p, radix); if (!Number.isFinite(n) || n < 0 || n > 255) throw new Error(`Invalid byte value "${p}".`); return n; });
        result = fromBytes(Uint8Array.from(bytes));
      }
    } else if (id === "unicode-converter" || id === "code-point-converter") {
      const encode = direction === "encode";
      if (encode) {
        result = Array.from(text, (ch) => {
          const cp = ch.codePointAt(0)!;
          if (id === "code-point-converter") return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
          return cp > 0xffff ? `\\u${((cp - 0x10000) >> 10).toString(16).padStart(4, "0")}\\u${(cp & 0x3ff).toString(16).padStart(4, "0")}` : `\\u${cp.toString(16).padStart(4, "0")}`;
        }).join(id === "code-point-converter" ? " " : "");
      } else {
        const tokens = id === "code-point-converter" ? text.match(/U\+[0-9a-fA-F]{4,6}/g) ?? [] : text.match(/\\u[0-9a-fA-F]{4}/g) ?? [];
        if (!tokens.length) throw new Error("No Unicode escapes or code points found.");
        result = tokens.map((t) => String.fromCodePoint(parseInt(t.replace(/U\+|\\u/gi, ""), 16))).join("");
      }
    } else if (id === "base32-encoder") {
      result = direction === "encode" ? base32encode(utf8(text)) : fromBytes(base32decode(text));
    } else if (id === "rot13") {
      result = text.replace(/[A-Za-z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
      });
    } else {
      result = direction === "encode" ? toMorse(text) : fromMorse(text);
    }
    tick(ctx, result.length, Math.max(result.length, 1), "Converting");
    return output(result);
  };
}

T["hex-encoder"] = encodeTool("hex-encoder", "encode");
T["hex-decoder"] = encodeTool("hex-decoder", "decode");
T["binary-converter"] = encodeTool("binary-converter", sopt({ options: { direction: "encode" } }, "direction", "encode") === "encode" ? "encode" : "decode");
// Direction is decided at run time for bidirectional tools.
for (const id of ["binary-converter", "ascii-converter", "octal-converter", "unicode-converter", "code-point-converter", "base32-encoder", "morse-code"]) {
  T[id] = async (input, ctx) => {
    const direction = sopt(input, "direction", "encode") === "decode" ? "decode" : "encode";
    return encodeTool(id, direction)(input, ctx);
  };
}
T["rot13"] = encodeTool("rot13", "encode");

T["url-parser"] = async (input, ctx) => {
  const raw = requiredText(input);
  let url: URL;
  try { url = new URL(raw); } catch (err) { throw new Error(`Invalid URL: ${(err as Error).message}`); }
  const data = {
    href: url.href, protocol: url.protocol, hostname: url.hostname, host: url.host, port: url.port,
    pathname: url.pathname, search: url.search, hash: url.hash, username: url.username, password: url.password ? "***" : "",
    params: Object.fromEntries(url.searchParams.entries()),
  };
  tick(ctx, raw.length, Math.max(raw.length, 1), "Parsing");
  const text = Object.entries(data).map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`).join("\n");
  return output(text, { json: data });
};

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|gbraid$|wbraid$|mc_cid$|mc_eid$|igshid$|ref$|ref_src$)/i;

T["url-cleaner"] = async (input, ctx) => {
  const raw = requiredText(input);
  let url: URL;
  try { url = new URL(raw); } catch (err) { throw new Error(`Invalid URL: ${(err as Error).message}`); }
  const removed: string[] = [];
  for (const key of Array.from(url.searchParams.keys())) if (TRACKING_PARAMS.test(key)) { removed.push(key); url.searchParams.delete(key); }
  tick(ctx, removed.length, Math.max(removed.length, 1), "Cleaning");
  return output(url.toString(), { json: { url: url.toString(), removed }, metadata: { removed: removed.length } });
};

T["utm-cleaner"] = async (input, ctx) => {
  const raw = requiredText(input);
  let url: URL;
  try { url = new URL(raw); } catch (err) { throw new Error(`Invalid URL: ${(err as Error).message}`); }
  const removed: string[] = [];
  for (const key of Array.from(url.searchParams.keys())) if (/^utm_/i.test(key)) { removed.push(key); url.searchParams.delete(key); }
  tick(ctx, removed.length, Math.max(removed.length, 1), "Cleaning");
  return output(url.toString(), { json: { url: url.toString(), removed }, metadata: { removed: removed.length } });
};

T["query-string-builder"] = async (input, ctx) => {
  const raw = input.options?.params ?? input.options?.values ?? input.text;
  const params = new URLSearchParams();
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach((item) => params.append(k, String(item)));
      else params.set(k, String(v));
    }
  } else if (typeof raw === "string") {
    for (const line of raw.split(/\r?\n/)) {
      const at = line.indexOf("=");
      if (at > 0) params.append(line.slice(0, at).trim(), line.slice(at + 1).trim());
    }
  } else throw new Error("Supply query parameters as a key/value object.");
  tick(ctx, Array.from(params.keys()).length, 1, "Building");
  const query = params.toString();
  const encoded = sopt(input, "spaceEncoding", "+") === "%20" ? query.replace(/\+/g, "%20") : query;
  return output(encoded ? `?${encoded}` : "");
};

T["query-string-parser"] = async (input, ctx) => {
  const raw = requiredText(input);
  const query = raw.includes("?") ? raw.slice(raw.indexOf("?") + 1) : raw;
  const params = new URLSearchParams(query);
  const pairs = Array.from(params.entries());
  tick(ctx, pairs.length, Math.max(pairs.length, 1), "Parsing");
  const text = pairs.map(([k, v]) => `${k}=${v}`).join("\n");
  return output(text, { json: Object.fromEntries(pairs), metadata: { parameters: pairs.length } });
};

T["utm-builder"] = async (input, ctx) => {
  // Text lines use key=value. Option values take precedence over text lines.
  const fields: Record<string, string> = {};
  for (const line of (input.text ?? "").split(/\r?\n/)) {
    const at = line.indexOf("=");
    if (at > 0) fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  const pick = (key: string) => sopt(input, key, fields[key] ?? "");
  const value = (key: string) => (bopt(input, "lowercase", false) ? pick(key).toLowerCase() : pick(key));
  const base = pick("url");
  if (!base) throw new Error("A base URL is required.");
  let url: URL;
  try { url = new URL(base); } catch (err) { throw new Error(`Invalid base URL: ${(err as Error).message}`); }
  url.searchParams.set("utm_source", value("source"));
  url.searchParams.set("utm_medium", value("medium"));
  url.searchParams.set("utm_campaign", value("campaign"));
  const term = value("term");
  const content = value("content");
  if (term) url.searchParams.set("utm_term", term);
  if (content) url.searchParams.set("utm_content", content);
  tick(ctx, 1, 1, "Building");
  return output(url.toString());
};

T["http-client"] = async (input, ctx) => {
  const spec = requestFrom(input);
  tick(ctx, 1, 1, "Preparing");
  const code = fetchCode(spec);
  return output(code, {
    json: spec,
    preview: { kind: "code", data: code },
    notice: "No network request was sent. Run the generated fetch code where network access is allowed.",
  });
};

T["curl-converter"] = async (input, ctx) => {
  const spec = parseCurl(requiredText(input));
  const target = sopt(input, "target", "fetch");
  let code: string;
  if (target === "axios") code = axiosCode(spec);
  else if (target === "python") code = `import requests\n\nr = requests.${spec.method.toLowerCase()}(${JSON.stringify(spec.url)}, headers=${JSON.stringify(spec.headers)}${spec.body ? `, data=${JSON.stringify(spec.body)}` : ""})\nprint(r.json())`;
  else if (target === "go") code = `package main\n\nimport (\n  "fmt"\n  "net/http"\n)\n\nfunc main() {\n  req, _ := http.NewRequest(${JSON.stringify(spec.method)}, ${JSON.stringify(spec.url)}, nil)\n${Object.entries(spec.headers).map(([k, v]) => `  req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`).join("\n")}\n  res, err := http.DefaultClient.Do(req)\n  fmt.Println(res, err)\n}`;
  else if (target === "php") code = `<?php\n$ch = curl_init(${JSON.stringify(spec.url)});\ncurl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${JSON.stringify(spec.method)});\n${spec.body ? `curl_setopt($ch, CURLOPT_POSTFIELDS, ${JSON.stringify(spec.body)});\n` : ""}curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);\necho curl_exec($ch);`;
  else code = fetchCode(spec);
  tick(ctx, code.length, Math.max(code.length, 1), "Converting");
  return output(code, { preview: { kind: "code", data: code }, json: spec });
};

T["curl-generator"] = async (input, ctx) => {
  const spec = requestFrom(input);
  tick(ctx, 1, 1, "Generating");
  return output(curlCommand(spec), { preview: { kind: "code", data: curlCommand(spec) } });
};

T["fetch-generator"] = async (input, ctx) => {
  const code = fetchCode(requestFrom(input));
  tick(ctx, code.length, Math.max(code.length, 1), "Generating");
  return output(code, { preview: { kind: "code", data: code } });
};

T["axios-generator"] = async (input, ctx) => {
  const code = axiosCode(requestFrom(input));
  tick(ctx, code.length, Math.max(code.length, 1), "Generating");
  return output(code, { preview: { kind: "code", data: code } });
};

T["httpie-generator"] = async (input, ctx) => {
  const code = httpieCommand(requestFrom(input));
  tick(ctx, code.length, Math.max(code.length, 1), "Generating");
  return output(code, { preview: { kind: "code", data: code } });
};

T["http-headers-reference"] = async (input, ctx) => {
  const query = queryOf(input).toLowerCase();
  const filtered = Object.entries(HEADERS).filter(([k, v]) => !query || k.toLowerCase().includes(query) || v.toLowerCase().includes(query));
  const rows = filtered.length ? filtered : Object.entries(HEADERS);
  tick(ctx, rows.length, Math.max(rows.length, 1), "Filtering");
  return output(rows.map(([k, v]) => `${k}: ${v}`).join("\n"), { json: Object.fromEntries(rows), preview: { kind: "table", data: rows } });
};

T["git-commands"] = async (input, ctx) => {
  const query = queryOf(input).toLowerCase();
  const filtered = GIT_COMMANDS.filter(([cmd, desc]) => !query || cmd.includes(query) || desc.toLowerCase().includes(query));
  const rows = filtered.length ? filtered : GIT_COMMANDS;
  tick(ctx, rows.length, Math.max(rows.length, 1), "Filtering");
  return output(rows.map(([cmd, desc]) => `${cmd} — ${desc}`).join("\n"), { json: rows.map(([cmd, desc]) => ({ command: cmd, description: desc })) });
};

T["ascii-table"] = async (input, ctx) => {
  const rows = Array.from({ length: 128 }, (_, i) => ({ dec: i, hex: i.toString(16).toUpperCase().padStart(2, "0"), oct: i.toString(8).padStart(3, "0"), bin: i.toString(2).padStart(8, "0"), char: i >= 32 && i !== 127 ? String.fromCharCode(i) : "·" }));
  tick(ctx, rows.length, Math.max(rows.length, 1), "Building");
  const text = ["DEC HEX OCT BIN CHR", ...rows.map((r) => `${String(r.dec).padStart(3)}  ${r.hex} ${r.oct} ${r.bin} ${r.char}`)].join("\n");
  return output(text, { json: rows, preview: { kind: "table", data: rows } });
};

T["gitignore-generator"] = async (input, ctx) => {
  const selected = Array.isArray(input.options?.templates) ? (input.options.templates as unknown[]).map(String) : String(sopt(input, "templates", "Node,OS")).split(",").map((s) => s.trim()).filter(Boolean);
  const lines: string[] = [];
  for (const name of selected) {
    if (!GITIGNORE_TEMPLATES[name]) throw new Error(`Unknown gitignore template "${name}".`);
    lines.push(`# ${name}`, ...GITIGNORE_TEMPLATES[name], "");
  }
  tick(ctx, selected.length, Math.max(selected.length, 1), "Combining");
  return output(lines.join("\n").trim() + "\n");
};

T["conventional-commit"] = async (input, ctx) => {
  const type = sopt(input, "type", "feat");
  if (!/^[a-z]+$/.test(type)) throw new Error("Commit type must be lowercase letters only.");
  const scope = sopt(input, "scope", "");
  const breaking = bopt(input, "breaking", false);
  const description = sopt(input, "description", (input.text ?? "").trim());
  if (!description) throw new Error("A commit description is required.");
  const body = sopt(input, "body", "");
  const footer = sopt(input, "footer", "");
  const header = `${type}${scope ? `(${scope})` : ""}${breaking ? "!" : ""}: ${description}`;
  const text = [header, body ? `\n${body}` : "", footer ? `\n${footer}` : ""].join("").trim() + "\n";
  tick(ctx, text.length, Math.max(text.length, 1), "Building");
  return output(text);
};

T["git-branch-name"] = async (input, ctx) => {
  const ticket = sopt(input, "ticket", "");
  const description = requiredText(input);
  const slug = description.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  if (!slug) throw new Error("Branch name is empty after normalization.");
  const prefix = sopt(input, "prefix", "feature");
  const name = [prefix, ticket.toLowerCase().replace(/[^a-z0-9]/g, ""), slug].filter(Boolean).join("/");
  tick(ctx, name.length, Math.max(name.length, 1), "Building");
  return output(name);
};

T["semver-parser"] = async (input, ctx) => {
  const version = parseSemVer(requiredText(input));
  tick(ctx, 1, 1, "Parsing");
  const text = `Major: ${version.major}\nMinor: ${version.minor}\nPatch: ${version.patch}\nPre-release: ${version.pre.join(".") || "none"}\nBuild: ${version.build.join(".") || "none"}`;
  return output(text, { json: version });
};

T["semver-calculator"] = async (input, ctx) => {
  const value = requiredText(input);
  const version = parseSemVer(value);
  const bump = sopt(input, "bump", "none");
  const compare = sopt(input, "compare", "");
  const range = sopt(input, "range", "");
  const data: Record<string, unknown> = { version: semVerString(version) };
  if (bump !== "none") data.bumped = semVerString(bumpSemVer(version, bump));
  if (compare) data.comparison = compareSemVer(version, parseSemVer(compare));
  if (range) data.satisfies = satisfiesRange(version, range);
  tick(ctx, 3, 3, "Calculating");
  const text = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
  return output(text, { json: data });
};

T["github-url-parser"] = async (input, ctx) => {
  const raw = requiredText(input);
  let url: URL;
  try { url = new URL(raw); } catch (err) { throw new Error(`Invalid URL: ${(err as Error).message}`); }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) throw new Error("GitHub URL must contain an owner and repository.");
  const owner = parts[0], repo = parts[1].replace(/\.git$/, "");
  const ref = parts[2] === "tree" || parts[2] === "blob" ? parts[3] ?? "main" : "main";
  const path = parts[2] === "tree" || parts[2] === "blob" ? parts.slice(4).join("/") : parts.slice(2).join("/");
  const base = `https://github.com/${owner}/${repo}`;
  const data = { owner, repo, ref, path, clone: `${base}.git`, zip: `${base}/archive/refs/heads/${ref}.zip`, raw: path ? `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}` : "" };
  tick(ctx, raw.length, Math.max(raw.length, 1), "Parsing");
  return output(Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n"), { json: data });
};

function rowsFromInput(input: ToolRunInput): { headers: string[]; rows: Record<string, string>[] } {
  const raw = requiredText(input);
  if (/^\s*[\[{]/.test(raw)) {
    const value = parseJsonOrThrow(raw);
    const array = Array.isArray(value) ? value : [value];
    if (!array.length || array.some((v) => !v || typeof v !== "object" || Array.isArray(v))) throw new Error("Expected an array of objects.");
    const flat = array.map((v) => Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, String(x ?? "")])));
    const headers = Array.from(new Set(flat.flatMap((v) => Object.keys(v))));
    return { headers, rows: flat.map((v) => Object.fromEntries(headers.map((h) => [h, v[h] ?? ""]))) };
  }
  const parsed = parseCsv(raw, delimiterOf(input));
  return { headers: parsed.headers, rows: parsed.rows };
}

T["sql-insert-generator"] = async (input, ctx) => {
  const { headers, rows } = rowsFromInput(input);
  const dialect = sopt(input, "dialect", "postgres");
  const text = inserts(headers, rows, sopt(input, "table", "data"), dialect);
  tick(ctx, rows.length, Math.max(rows.length, 1), "Generating");
  return output(text, { preview: { kind: "code", data: text }, metadata: { statements: rows.length } });
};

T["sql-in-clause"] = async (input, ctx) => {
  const raw = requiredText(input);
  const values = /^\s*\[/.test(raw) ? (parseJsonOrThrow(raw) as unknown[]).map(String) : raw.split(/[\n,]+/).map((v) => v.trim()).filter(Boolean);
  if (!values.length) throw new Error("No values supplied for the IN clause.");
  const text = `IN (${values.map((v) => v.replace(/'/g, "''")).map((v) => `'${v}'`).join(", ")})`;
  tick(ctx, values.length, Math.max(values.length, 1), "Generating");
  return output(text, { json: values, metadata: { values: values.length } });
};

T["mock-json"] = async (input, ctx) => {
  const { DATA_TOOLS } = await import("../../data/helpers/shared");
  return DATA_TOOLS["mock-json"](input, ctx);
};

const HTML_BLOCK_TAGS = /^(p|div|section|article|header|footer|ul|ol|li|h[1-6]|blockquote|pre|table|tr|td|th|br|hr|span|strong|em|a|code|img|main|nav|aside)$/i;

function formatMarkup(value: string, kind: "html" | "css"): string {
  if (kind === "css") {
    return value.replace(/\s*([{}:;,])\s*/g, "$1").replace(/;/g, ";\n").replace(/\{/g, " {\n").replace(/\}/g, "}\n").split("\n").map((l) => l.trim()).filter(Boolean).join("\n").replace(/([^{])\{/g, "$1 {");
  }
  const tokens = value.replace(/>\s*</g, "><").match(/<[^>]+>|[^<]+/g) ?? [];
  let indent = 0;
  const lines: string[] = [];
  for (const token of tokens) {
    const name = token.match(/^<\/?([a-z][\w-]*)/i)?.[1] ?? "";
    if (HTML_BLOCK_TAGS.test(name) && token.startsWith("</")) indent = Math.max(0, indent - 1);
    const trimmed = token.trim();
    if (trimmed) lines.push("  ".repeat(indent) + trimmed);
    if (HTML_BLOCK_TAGS.test(name) && token.startsWith("<") && !token.startsWith("</") && !token.endsWith("/>") && !/^(br|hr|img|input|meta|link)$/i.test(name)) indent++;
  }
  return lines.join("\n");
}

T["html-formatter"] = async (input, ctx) => {
  const text = formatMarkup(requiredText(input), "html");
  tick(ctx, text.length, Math.max(text.length, 1), "Formatting");
  return output(text, { preview: { kind: "code", data: text } });
};

T["html-minifier"] = async (input, ctx) => {
  const text = sanitizeHtml(requiredText(input))
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+/g, ">")
    .replace(/\s+</g, "<")
    .trim();
  tick(ctx, text.length, Math.max(text.length, 1), "Minifying");
  return output(text);
};

T["css-formatter"] = async (input, ctx) => {
  const text = formatMarkup(requiredText(input), "css");
  tick(ctx, text.length, Math.max(text.length, 1), "Formatting");
  return output(text, { preview: { kind: "code", data: text } });
};

T["css-minifier"] = async (input, ctx) => {
  const parts = requiredText(input).split(/(\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g);
  const text = parts.map((p, i) => (i % 2 ? (p.startsWith("/*") ? "" : p) : p.replace(/\s*([{}:;,>])\s*/g, "$1").replace(/\s+/g, " "))).join("").trim();
  tick(ctx, text.length, Math.max(text.length, 1), "Minifying");
  return output(text);
};

function playground(input: ToolRunInput, ctx: ToolRunContext, language: "html" | "css" | "javascript"): Promise<ToolResult> {
  const code = requiredText(input);
  const mode = sopt(input, "mode", "preview");
  let html: string;
  if (language === "javascript") {
    const log = escapeHtml(code);
    const doc = `<!doctype html><html><body><pre id="log"></pre><script>const old=console.log;console.log=(...a)=>{document.getElementById('log').textContent+=a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')+'\\n';old(...a)};try{${code.replace(/<\/script/gi, "<\\/script")}}catch(e){console.error(e.message)}<\/script></body></html>`;
    html = `<iframe class="dsh-playground" sandbox="allow-scripts" srcdoc="${escapeHtml(doc).replace(/"/g, "&quot;")}" title="JavaScript sandbox"></iframe><pre>${log}</pre>`;
  } else if (language === "css") {
    const markup = sopt(input, "markup", "<h1>Hello</h1><p>Style this text.</p>");
    const doc = `<!doctype html><html><head><style>${code.replace(/<\/style/gi, "<\\/style")}</style></head><body>${markup}</body></html>`;
    html = `<iframe class="dsh-playground" sandbox="allow-scripts" srcdoc="${escapeHtml(doc).replace(/"/g, "&quot;")}" title="CSS sandbox"></iframe>`;
  } else {
    const doc = sanitizeHtml(code);
    html = `<iframe class="dsh-playground" sandbox="allow-scripts" srcdoc="${escapeHtml(doc).replace(/"/g, "&quot;")}" title="HTML sandbox"></iframe>`;
  }
  tick(ctx, code.length, Math.max(code.length, 1), "Preparing sandbox");
  return Promise.resolve({
    text: mode === "code" ? code : html,
    html: mode === "preview" ? html : undefined,
    preview: { kind: "html", data: html, caption: `${language} sandbox` },
    json: { language, mode, code },
    notice: "No network request is made by this tool. The sandbox has no same-origin access and cannot open windows or navigate.",
  });
}

T["html-playground"] = (input, ctx) => playground(input, ctx, "html");
T["css-playground"] = (input, ctx) => playground(input, ctx, "css");
T["javascript-playground"] = (input, ctx) => playground(input, ctx, "javascript");

T["regex-escape"] = async (input) => output(escapeRegex(requiredText(input)));

T["regex-splitter"] = async (input, ctx) => {
  const source = sopt(input, "pattern", "");
  if (!source) throw new Error("A split pattern is required.");
  let re: RegExp;
  try { re = new RegExp(source, sopt(input, "flags", "")); } catch (err) { throw new Error(`Invalid regular expression: ${(err as Error).message}`); }
  const parts = requiredText(input).split(re);
  tick(ctx, parts.length, Math.max(parts.length, 1), "Splitting");
  return output(JSON.stringify(parts, null, 2), { json: parts, metadata: { parts: parts.length } });
};

T["regex-match-extractor"] = async (input, ctx) => {
  const source = sopt(input, "pattern", "\\b\\w+\\b");
  let re: RegExp;
  try { re = new RegExp(source, sopt(input, "flags", "g")); } catch (err) { throw new Error(`Invalid regular expression: ${(err as Error).message}`); }
  const text = requiredText(input);
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  let guard = 0;
  const scan = re.flags.includes("g") || re.flags.includes("y") ? re : new RegExp(re.source, `${re.flags}g`);
  while ((m = scan.exec(text)) && guard++ < 10000) {
    matches.push(sopt(input, "group", "0") === "0" ? m[0] : m[Number(sopt(input, "group", "0"))] ?? "");
    if (m[0] === "") scan.lastIndex++;
  }
  tick(ctx, matches.length, Math.max(matches.length, 1), "Extracting");
  return output(matches.join("\n"), { json: matches, metadata: { matches: matches.length } });
};

T["subnet-calculator"] = async (input, ctx) => {
  const raw = requiredText(input).trim();
  const [ip, prefixText] = raw.split("/");
  const ipParts = parseIpv4(ip);
  const prefix = Number(prefixText);
  if (!ipParts || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error("Enter an IPv4 CIDR such as 192.168.1.10/24.");
  const mask = maskFor(prefix);
  const base = (ipToInt(ipParts) & mask) >>> 0;
  const broadcast = (base | (~mask >>> 0)) >>> 0;
  const first = prefix === 32 ? base : base + 1;
  const last = prefix === 31 ? broadcast : broadcast - 1;
  const data = { address: ip, prefix, netmask: intToIp(mask), network: `${intToIp(base)}/${prefix}`, broadcast: intToIp(broadcast), firstHost: prefix < 31 ? intToIp(first) : "none", lastHost: prefix < 31 ? intToIp(last) : "none", hostCount: prefix >= 31 ? 0 : Math.pow(2, 32 - prefix) - 2 };
  tick(ctx, 1, 1, "Calculating");
  return output(Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n"), { json: data });
};

T["cidr-splitter"] = async (input, ctx) => {
  const [ip, prefixText] = requiredText(input).trim().split("/");
  const ipParts = parseIpv4(ip);
  const prefix = Number(prefixText);
  const newPrefix = nopt(input, "newPrefix", prefix + 1);
  if (!ipParts || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error("Enter an IPv4 CIDR such as 10.0.0.0/16.");
  if (!Number.isInteger(newPrefix) || newPrefix <= prefix || newPrefix > 32) throw new Error("The new prefix must be larger than the original and at most 32.");
  const count = Math.pow(2, newPrefix - prefix);
  if (count > 4096) throw new Error("Too many subnets (limit 4096).");
  const base = (ipToInt(ipParts) & maskFor(prefix)) >>> 0;
  const step = Math.pow(2, 32 - newPrefix);
  const subnets: string[] = [];
  for (let i = 0; i < count; i++) { tick(ctx, i, count, "Splitting"); subnets.push(`${intToIp(base + i * step)}/${newPrefix}`); }
  return output(subnets.join("\n"), { json: subnets, metadata: { subnets: subnets.length } });
};

T["ip-range-to-cidr"] = async (input, ctx) => {
  const raw = requiredText(input).trim();
  const [startText, endText] = raw.split(/\s*[-–]\s*/);
  const startIp = parseIpv4(startText ?? "");
  const endIp = parseIpv4(endText ?? "");
  if (!startIp || !endIp) throw new Error("Enter a range such as 192.168.0.1 - 192.168.0.20.");
  const start = ipToInt(startIp), end = ipToInt(endIp);
  if (start > end) throw new Error("The start address must not be greater than the end address.");
  const blocks: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    let block = cidrOf(cursor, end);
    const [ip, prefixText] = block.split("/");
    const size = Math.pow(2, 32 - Number(prefixText));
    if (cursor + size - 1 > end) {
      let prefix = Number(prefixText);
      while (prefix < 32 && cursor + Math.pow(2, 32 - prefix) - 1 > end) prefix++;
      block = `${intToIp((cursor & maskFor(prefix)) >>> 0)}/${prefix}`;
    }
    blocks.push(block);
    cursor = (ipToInt(ip.split(".").map(Number)) + Math.pow(2, 32 - Number(block.split("/")[1])));
    tick(ctx, blocks.length, 256, "Converting");
    if (blocks.length > 256) throw new Error("Too many CIDR blocks (limit 256).");
  }
  return output(blocks.join("\n"), { json: blocks, metadata: { blocks: blocks.length } });
};

T["ipv6-calculator"] = async (input, ctx) => {
  const parts = ipv6Parts(requiredText(input));
  if (parts.groups.length !== 8) throw new Error("IPv6 address must expand to eight groups.");
  const expanded = parts.groups.map((g) => g.padStart(4, "0")).join(":");
  const compressed = compressIpv6(parts.groups.map((g) => g.replace(/^0+(?=\d)/, "")));
  const data = { input: requiredText(input), expanded, compressed, groups: parts.groups, prefix: parts.prefix ?? null };
  tick(ctx, 8, 8, "Calculating");
  return output(`Expanded: ${expanded}\nCompressed: ${compressed}\nPrefix: ${data.prefix ?? "none"}`, { json: data });
};

T["ip-converter"] = async (input, ctx) => {
  const raw = requiredText(input).trim();
  let ip: number[] | null;
  if (/^\d+$/.test(raw)) ip = [((Number(raw) >>> 24) & 255), ((Number(raw) >>> 16) & 255), ((Number(raw) >>> 8) & 255), Number(raw) & 255];
  else if (/^[0-9a-fA-F]{8}$/.test(raw)) ip = [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16), parseInt(raw.slice(6, 8), 16)];
  else ip = parseIpv4(raw);
  if (!ip) throw new Error("Enter an IPv4 address, a 32-bit integer, or 8 hex digits.");
  const value = ipToInt(ip);
  const data = { address: ip.join("."), integer: value, hex: `0x${value.toString(16).padStart(8, "0")}`, binary: ip.map((n) => n.toString(2).padStart(8, "0")).join("."), mappedIPv6: `::ffff:${ip[0].toString(16)}${ip[1].toString(16).padStart(2, "0")}:${ip[2].toString(16)}${ip[3].toString(16).padStart(2, "0")}` };
  tick(ctx, 4, 4, "Converting");
  return output(Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n"), { json: data });
};

T["chmod-calculator"] = async (input, ctx) => {
  let octal: number;
  const raw = requiredText(input).trim();
  if (raw && /^[0-7]{3,4}$/.test(raw)) octal = parseInt(raw.slice(-3), 8);
  else {
    const flags = input.options ?? {};
    const bits = [
      bopt(input, "ownerRead", Boolean(flags.ownerRead)) ? 4 : 0,
      bopt(input, "ownerWrite", Boolean(flags.ownerWrite)) ? 2 : 0,
      bopt(input, "ownerExecute", Boolean(flags.ownerExecute)) ? 1 : 0,
      bopt(input, "groupRead", Boolean(flags.groupRead)) ? 4 : 0,
      bopt(input, "groupWrite", Boolean(flags.groupWrite)) ? 2 : 0,
      bopt(input, "groupExecute", Boolean(flags.groupExecute)) ? 1 : 0,
      bopt(input, "otherRead", Boolean(flags.otherRead)) ? 4 : 0,
      bopt(input, "otherWrite", Boolean(flags.otherWrite)) ? 2 : 0,
      bopt(input, "otherExecute", Boolean(flags.otherExecute)) ? 1 : 0,
    ];
    octal = (bits[0] + bits[1] + bits[2]) * 64 + (bits[3] + bits[4] + bits[5]) * 8 + (bits[6] + bits[7] + bits[8]);
  }
  const symbolic = Array.from(octal.toString(8).padStart(3, "0"), (digit) => {
    const d = Number(digit);
    return `${d & 4 ? "r" : "-"}${d & 2 ? "w" : "-"}${d & 1 ? "x" : "-"}`;
  }).join("");
  const data = { octal: octal.toString(8).padStart(3, "0"), symbolic, mode: `0${octal.toString(8).padStart(3, "0")}`, umask: (0o777 & ~octal).toString(8).padStart(3, "0") };
  tick(ctx, 3, 3, "Calculating");
  return output(`Octal: ${data.mode}\nSymbolic: -${symbolic}\nUmask for this mode: ${data.umask}`, { json: data });
};

export const DEVELOPER_TOOLS: Readonly<Record<string, ToolFn>> = T;

export async function runDeveloperTool(id: string, input: ToolRunInput, context: ToolRunContext): Promise<ToolResult> {
  check(context);
  const fn = T[id];
  if (!fn) throw new Error(`Unknown developer implementation "${id}".`);
  return fn(input, context);
}

T["timezone-converter"] = async (input, ctx) => {
  const raw = sopt(input, "time", "").trim();
  const date = raw ? new Date(raw) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error(`Cannot parse time "${raw}".`);
  const zonesOption = input.options?.zones;
  let zones: string[] = ["UTC", "Asia/Kolkata", "America/New_York", "Europe/London"];
  if (Array.isArray(zonesOption)) zones = zonesOption.map(String);
  else if (typeof zonesOption === "string" && zonesOption.trim()) zones = zonesOption.split(",").map((z) => z.trim()).filter(Boolean);
  const rows = zones.map((zone) => {
    try {
      return {
        zone,
        local: new Intl.DateTimeFormat(undefined, { timeZone: zone, dateStyle: "full", timeStyle: "long" }).format(date),
        iso: new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(date),
      };
    } catch { return { zone, local: "Unknown time zone", iso: "Unknown time zone" }; }
  });
  tick(ctx, rows.length, Math.max(rows.length, 1), "Converting");
  const text = rows.map((r) => `${r.zone}: ${r.local}`).join("\n");
  return output(text, { json: { source: date.toISOString(), zones: rows } });
};

/** Resolve catalog alias presets across developer, text and data tool families. */
export async function runDeveloperAlias(id: string, input: ToolRunInput, context: ToolRunContext): Promise<ToolResult> {
  check(context);
  if (id === "base64") {
    const mode = sopt(input, "mode", "encode");
    return mode === "decode" ? T["base64-decode"](input, context) : T["base64"](input, context);
  }
  for (const key of ["mode", "target", "language", "kind"] as const) {
    const value = input.options?.[key];
    if (typeof value !== "string" || value === id) continue;
    if (T[value]) return T[value](input, context);
    if (TEXT_TOOLS[value]) return runTextTool(value, input, context);
    if (DATA_TOOLS[value]) return runDataTool(value, input, context);
  }
  return runDeveloperTool(id, input, context);
}
