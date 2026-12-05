// Detects an HTML document marker in the first 512 bytes.
// Shared by e2e checks that must not accept plain text that starts with "<".
const HEAD_BYTES = 512;

export function looksLikeHtml(bytes: Uint8Array): boolean {
  const head = new TextDecoder("utf-8").decode(bytes.subarray(0, HEAD_BYTES));
  return /<!doctype html|<html/i.test(head);
}
