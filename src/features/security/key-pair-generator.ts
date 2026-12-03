// Canonical key-pair module. `kind` preset selects ssh/rsa; `algorithm`
// selects Ed25519, RSA or ECDSA.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { generateKeyPair, type KeyKind } from "./helpers/crypto";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const presetKind = String(o.kind ?? "");
  let kind: KeyKind = "ed25519";
  if (presetKind === "ssh") kind = String(o.algorithm ?? "ed25519") === "rsa" ? "rsa" : "ed25519";
  else if (presetKind === "rsa") kind = "rsa";
  else {
    const selected = String(o.algorithm ?? "ed25519").toLowerCase();
    if (selected === "rsa") kind = "rsa";
    else if (selected === "ecdsa" || selected === "ec") kind = "ecdsa";
  }
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const bits = Math.max(2048, Math.min(4096, Number(o.bits) || 2048));
  const result = await generateKeyPair(kind, bits);
  const files = [
    { name: `${kind}_public.pem`, blob: new Blob([result.publicPem], { type: "text/plain" }) },
    { name: `${kind}_private.pem`, blob: new Blob([result.privatePem], { type: "text/plain" }) },
    { name: `${kind}_public.jwk.json`, blob: new Blob([JSON.stringify(result.publicJwk, null, 2)], { type: "application/json" }) },
  ];
  if (presetKind === "ssh") files.push({ name: "id.pub", blob: new Blob([`${result.sshPublic}\n`], { type: "text/plain" }) });
  return {
    text: `${result.sshPublic}\n\nFingerprint SHA256: ${result.fingerprintSha256}`,
    files,
    json: result,
    metadata: { algorithm: result.algorithm, kind, fingerprint: result.fingerprintSha256 },
    notice: result.notice,
  };
};
export default impl;
