// Canonical hash impl: text hashing, HMAC and file checksums (`source:file`).

import type { ToolImplementation, ToolResult } from "../../core/types";
import { hashBytes, hmacBytes, type HashAlg } from "./helpers/crypto";

const ALGS: HashAlg[] = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const source = String(o.source ?? "text");
  const algorithm = String(o.algorithm ?? "SHA-256") as HashAlg;
  if (!ALGS.includes(algorithm)) throw new Error(`Unsupported hash algorithm: ${algorithm}.`);
  const secret = String(o.secret ?? "");
  const results: Array<{ name: string; algorithm: string; value: string }> = [];

  if (source === "file") {
    const files = input.files ?? [];
    if (!files.length) throw new Error("Choose a file to hash.");
    for (let i = 0; i < files.length; i++) {
      if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
      const bytes = new Uint8Array(await files[i].arrayBuffer());
      const value = secret ? await hmacBytes(bytes, secret, algorithm) : await hashBytes(bytes, algorithm);
      results.push({ name: files[i].name, algorithm: secret ? `HMAC-${algorithm}` : algorithm, value });
      ctx.onProgress?.(((i + 1) / files.length) * 100, files[i].name);
    }
  } else {
    const text = input.text ?? "";
    if (!text) throw new Error("Type some text to hash.");
    const bytes = new TextEncoder().encode(text);
    const selected = Array.isArray(o.algorithms) ? o.algorithms.map(String) : [algorithm];
    for (const alg of selected) {
      if (!ALGS.includes(alg as HashAlg)) continue;
      if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
      const a = alg as HashAlg;
      results.push({ name: "text", algorithm: secret ? `HMAC-${a}` : a, value: secret ? await hmacBytes(bytes, secret, a) : await hashBytes(bytes, a) });
    }
    if (!results.length) throw new Error("Choose at least one hash algorithm.");
  }

  return {
    text: results.map((r) => `${r.algorithm} (${r.name}): ${r.value}`).join("\n"),
    json: results,
    metadata: { count: results.length, algorithm, source },
  };
};
export default impl;
