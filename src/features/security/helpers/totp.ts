// TOTP/HOTP with otpauth URI parsing and local QR generation.

import type { ToolRunContext } from "../../../core/types";
import { t } from "../../../core/i18n";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Decode(input: string, locale?: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[=\s-]/g, "").replace(/0/g, "O").replace(/1/g, "I");
  if (!clean) throw new Error(t("tool.totp.base32Empty", locale));
  let bits = "";
  for (const c of clean) {
    const idx = BASE32.indexOf(c);
    if (idx < 0) throw new Error(t("tool.totp.base32Invalid", locale, { char: c }));
    bits += idx.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(bytes);
}

export function base32Encode(bytes: Uint8Array): string {
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i < bits.length; i += 5) out += BASE32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
}

export interface Otpauth {
  type: "totp" | "hotp";
  label: string;
  secret: string;
  issuer: string;
  algorithm: "SHA-1" | "SHA-256" | "SHA-512";
  digits: 6 | 7 | 8;
  period: number;
  counter: number;
}

export function parseOtpauth(uri: string, locale?: string): Otpauth {
  let url: URL;
  try { url = new URL(uri.trim()); }
  catch { throw new Error(t("tool.totp.uriInvalid", locale)); }
  if (url.protocol !== "otpauth:") throw new Error(t("tool.totp.uriProtocol", locale));
  const type = url.host.toLowerCase();
  if (type !== "totp" && type !== "hotp") throw new Error(t("tool.totp.typeUnsupported", locale, { type }));
  const params = url.searchParams;
  const secret = params.get("secret") ?? "";
  if (!secret) throw new Error(t("tool.totp.noSecret", locale));
  const algo = (params.get("algorithm") ?? "SHA-1").toUpperCase();
  const digits = Number(params.get("digits") ?? 6);
  return {
    type,
    label: decodeURIComponent(url.pathname.replace(/^\//, "")),
    secret,
    issuer: params.get("issuer") ?? decodeURIComponent(url.pathname.replace(/^\//, "").split(":")[0]),
    algorithm: algo === "SHA256" ? "SHA-256" : algo === "SHA512" ? "SHA-512" : "SHA-1",
    digits: ([6, 7, 8].includes(digits) ? digits : 6) as 6 | 7 | 8,
    period: Math.max(1, Number(params.get("period") ?? 30)),
    counter: Math.max(0, Number(params.get("counter") ?? 0)),
  };
}

export async function hotp(secret: string, counter: number, opts: { digits?: number; algorithm?: string; locale?: string } = {}): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error(t("tool.totp.noWebCrypto", opts.locale));
  const keyBytes = base32Decode(secret, opts.locale);
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(0, Math.floor(counter / 2 ** 32), false);
  new DataView(msg.buffer).setUint32(4, counter >>> 0, false);
  const alg = (opts.algorithm ?? "SHA-1") as "SHA-1" | "SHA-256" | "SHA-512";
  const key = await crypto.subtle.importKey("raw", keyBytes as BufferSource, { name: "HMAC", hash: alg }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg as BufferSource));
  const offset = mac[mac.length - 1] & 0x0f;
  const binary = ((mac[offset] & 0x7f) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
  const digits = opts.digits ?? 6;
  return String(binary % 10 ** digits).padStart(digits, "0");
}

export async function totp(secret: string, opts: { digits?: number; period?: number; algorithm?: string; at?: number; locale?: string } = {}): Promise<string> {
  const period = opts.period ?? 30;
  const counter = Math.floor((opts.at ?? Date.now()) / 1000 / period);
  return hotp(secret, counter, { digits: opts.digits, algorithm: opts.algorithm, locale: opts.locale });
}

export function otpauthUri(cfg: Otpauth): string {
  const label = encodeURIComponent(cfg.label);
  const issuer = encodeURIComponent(cfg.issuer);
  const params = new URLSearchParams({
    secret: cfg.secret.toUpperCase().replace(/\s/g, ""),
    issuer: cfg.issuer,
    algorithm: cfg.algorithm.replace("-", ""),
    digits: String(cfg.digits),
  });
  if (cfg.type === "totp") params.set("period", String(cfg.period));
  else params.set("counter", String(cfg.counter));
  return `otpauth://${cfg.type}/${issuer}:${label}?${params.toString()}`;
}

export async function qrDataUrl(data: string): Promise<string> {
  const QRCode = (await import("qrcode")).default;
  return await QRCode.toDataURL(data, { width: 256, margin: 2, errorCorrectionLevel: "M" });
}

export async function qrSvg(data: string): Promise<string> {
  const QRCode = (await import("qrcode")).default;
  return await QRCode.toString(data, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
}

export function secondsRemaining(period = 30, at = Date.now()): number {
  return period - (Math.floor(at / 1000) % period);
}

export function assertAlive(ctx?: ToolRunContext): void {
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
}
