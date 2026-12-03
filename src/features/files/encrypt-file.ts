// Canonical impl for Encrypt File and Decrypt File.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { decryptBytes, encryptBytes } from "./helpers/crypto";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const files = input.files ?? [];
  if (!files.length) throw new Error("Choose a file.");
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const password = String(opts.password ?? "");
  if (!password) throw new Error("Enter a password.");
  const mode = String(opts.mode ?? "encrypt");
  const file = files[0];

  if (mode === "decrypt") {
    const result = await decryptBytes(file, password, ctx);
    return {
      files: [result],
      metadata: { decrypted: true, bytes: result.blob.size, name: result.name },
      notice: "Decrypted with PBKDF2-SHA256 (250,000 iterations) and AES-256-GCM.",
    };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ctx.signal.aborted) throw new DOMException("Operation cancelled", "AbortError");
  const blob = await encryptBytes(bytes, password, file.name, file.type, ctx);
  return {
    files: [{ name: `${file.name}.enc`, blob }],
    metadata: { encrypted: true, bytes: blob.size, algorithm: "AES-256-GCM" },
    notice: "The password is not stored. Recovery is impossible if it is lost.",
  };
};
export default impl;
