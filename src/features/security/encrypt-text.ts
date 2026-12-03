// Password-protected text encryption. `mode:decrypt` alias shares this module.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { decryptBytes, encryptBytes } from "../files/helpers/crypto";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const password = String(o.password ?? "");
  if (!password) throw new Error("Enter a password.");
  const mode = String(o.mode ?? "encrypt");
  const text = (input.text ?? "").trim();
  if (!text) throw new Error("Enter some text.");

  if (mode === "decrypt") {
    let blob: Blob;
    try { blob = new Blob([Uint8Array.from(atob(text), (c) => c.charCodeAt(0))], { type: "application/octet-stream" }); }
    catch { throw new Error("The encrypted text is not valid Base64."); }
    const result = await decryptBytes(blob, password, ctx);
    return { text: await result.blob.text(), metadata: { decrypted: true, characters: (await result.blob.text()).length } };
  }

  const bytes = new TextEncoder().encode(text);
  const blob = await encryptBytes(bytes, password, "message.txt", "text/plain", ctx);
  const encoded = btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())));
  return {
    text: encoded,
    metadata: { encrypted: true, characters: encoded.length, algorithm: "AES-256-GCM" },
    notice: "The Base64 output contains the salt, IV and PBKDF2 iteration count. The password is not stored.",
  };
};
export default impl;
