// WebCrypto helpers shared by file and text encryption tools.
// No DOM access at module load.

import type { ToolRunContext } from "../../../core/types";

const HEADER = new TextEncoder().encode("YORD-ENC-v1\n");
const ITERATIONS = 250_000;

export interface EncryptedPayload {
  name: string;
  type: string;
  salt: Uint8Array;
  iv: Uint8Array;
  ciphertext: Uint8Array;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}

export function base64ToBytes(b64: string): Uint8Array {
  const raw = atob(b64.replace(/\s/g, ""));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function hex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function digest(bytes: Uint8Array, algorithm: string = "SHA-256"): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("WebCrypto is unavailable in this context.");
  return hex(new Uint8Array(await crypto.subtle.digest(algorithm, bytes as BufferSource)));
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function packEncrypted(payload: EncryptedPayload): Blob {
  const meta = new TextEncoder().encode(JSON.stringify({
    v: 1,
    name: payload.name,
    type: payload.type,
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: bytesToBase64(payload.salt),
    iv: bytesToBase64(payload.iv),
  }));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, meta.length, true);
  const out = new Uint8Array(HEADER.length + 4 + meta.length + payload.ciphertext.length);
  out.set(HEADER, 0);
  out.set(len, HEADER.length);
  out.set(meta, HEADER.length + 4);
  out.set(payload.ciphertext, HEADER.length + 4 + meta.length);
  return new Blob([out as BlobPart], { type: "application/octet-stream" });
}

export async function unpackEncrypted(blob: Blob): Promise<EncryptedPayload> {
  const all = new Uint8Array(await blob.arrayBuffer());
  const header = all.subarray(0, HEADER.length);
  if (new TextDecoder().decode(header) !== new TextDecoder().decode(HEADER)) {
    throw new Error("This is not a Yord encrypted file.");
  }
  const metaLen = new DataView(all.buffer, all.byteOffset + HEADER.length, 4).getUint32(0, true);
  const metaBytes = all.subarray(HEADER.length + 4, HEADER.length + 4 + metaLen);
  let meta: Record<string, unknown>;
  try { meta = JSON.parse(new TextDecoder().decode(metaBytes)); }
  catch { throw new Error("The encrypted file header is corrupt."); }
  if (meta.v !== 1 || meta.kdf !== "PBKDF2-SHA256") throw new Error("Unsupported encrypted file format.");
  return {
    name: String(meta.name ?? "decrypted.bin"),
    type: String(meta.type ?? "application/octet-stream"),
    salt: base64ToBytes(String(meta.salt)),
    iv: base64ToBytes(String(meta.iv)),
    ciphertext: all.subarray(HEADER.length + 4 + metaLen),
  };
}

export async function encryptBytes(
  bytes: Uint8Array,
  password: string,
  name: string,
  type: string,
  ctx?: ToolRunContext,
): Promise<Blob> {
  if (!password) throw new Error("Enter a password.");
  if (!globalThis.crypto?.subtle) throw new Error("WebCrypto is unavailable in this context.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, bytes as BufferSource));
  return packEncrypted({ name, type, salt, iv, ciphertext });
}

export async function decryptBytes(blob: Blob, password: string, ctx?: ToolRunContext): Promise<{ name: string; blob: Blob }> {
  if (!password) throw new Error("Enter a password.");
  const payload = await unpackEncrypted(blob);
  const key = await deriveKey(password, payload.salt);
  if (ctx?.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: payload.iv as BufferSource }, key, payload.ciphertext as BufferSource);
  } catch {
    throw new Error("Wrong password or the encrypted file was modified.");
  }
  return { name: payload.name, blob: new Blob([plain], { type: payload.type || "application/octet-stream" }) };
}

export async function randomBytes(n: number): Promise<Uint8Array> {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure randomness is unavailable.");
  return crypto.getRandomValues(new Uint8Array(n));
}
