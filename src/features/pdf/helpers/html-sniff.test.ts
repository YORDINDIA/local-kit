import { describe, expect, it } from "vitest";
import { looksLikeHtml } from "./html-sniff";

const encode = (text: string) => new TextEncoder().encode(text);

describe("looksLikeHtml", () => {
  it("accepts a lowercase doctype", () => {
    expect(looksLikeHtml(encode("<!doctype html><html></html>"))).toBe(true);
  });

  it("accepts an uppercase doctype", () => {
    expect(looksLikeHtml(encode("<!DOCTYPE HTML>\n<html></html>"))).toBe(true);
  });

  it("accepts an html element without a doctype", () => {
    expect(looksLikeHtml(encode("<HTML lang=\"en\"><body></body></HTML>"))).toBe(true);
  });

  it("accepts a marker after a leading byte order mark", () => {
    expect(looksLikeHtml(encode("\uFEFF<!doctype html>"))).toBe(true);
  });

  it("rejects a paragraph fragment", () => {
    expect(looksLikeHtml(encode("<p>Hello</p>"))).toBe(false);
  });

  it("rejects plain text", () => {
    expect(looksLikeHtml(encode("Plain text document"))).toBe(false);
  });

  it("rejects an empty buffer", () => {
    expect(looksLikeHtml(new Uint8Array(0))).toBe(false);
  });

  it("ignores a marker that starts after the first 512 bytes", () => {
    const padding = "x".repeat(600);
    expect(looksLikeHtml(encode(`${padding}<!doctype html>`))).toBe(false);
  });
});
