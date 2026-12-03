// Canonical JWT impl: decode, inspect and HMAC sign/verify.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { decodeJwt, signHmacJwt, verifyHmacJwt } from "./helpers/crypto";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const mode = String(o.mode ?? "decode");
  const token = (input.text ?? "").trim();

  if (mode === "generator") {
    let payload: unknown;
    try { payload = JSON.parse(token || "{}"); }
    catch { throw new Error("The payload must be valid JSON."); }
    const secret = String(o.secret ?? "");
    if (!secret) throw new Error("Enter a signing secret.");
    const alg = String(o.algorithm ?? "HS256");
    const signed = await signHmacJwt(payload, secret, alg);
    return { text: signed, metadata: { algorithm: alg, characters: signed.length }, notice: "Signed locally with HMAC. No key leaves the browser." };
  }

  if (!token) throw new Error("Paste a JWT first.");
  const decoded = decodeJwt(token);
  const header = decoded.header as Record<string, unknown>;
  const payload = decoded.payload as Record<string, unknown>;
  const now = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === "number" ? payload.exp : undefined;
  const iat = typeof payload.iat === "number" ? payload.iat : undefined;
  const nbf = typeof payload.nbf === "number" ? payload.nbf : undefined;
  const status = exp === undefined ? "no expiry claim" : exp < now ? "expired" : "valid time window";

  let verified: boolean | string = "not checked";
  const secret = String(o.secret ?? "");
  if (secret && mode === "inspect") {
    if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
    try { verified = await verifyHmacJwt(token, secret); }
    catch (err) { verified = (err as Error).message; }
  }

  return {
    text: `Algorithm: ${String(header.alg ?? "none")}\nStatus: ${status}\nIssuer: ${String(payload.iss ?? "-")}\nSubject: ${String(payload.sub ?? "-")}\nExpires: ${exp ? new Date(exp * 1000).toISOString() : "-"}\nSignature: ${verified}`,
    json: { header, payload, signature: decoded.signature, status, exp, iat, nbf, verified },
    metadata: { algorithm: String(header.alg ?? "unknown"), status },
    notice: mode === "inspect" && !secret
      ? "Enter the HMAC secret to verify the signature. RS/PS/ES/EdDSA signatures are decoded but not verified here."
      : undefined,
  };
};
export default impl;
