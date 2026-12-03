import { describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../../src/core/types";
import base64 from "../../../src/features/developer/base64";
import base64Decode from "../../../src/features/developer/base64-decode";
import hexEncoder from "../../../src/features/developer/hex-encoder";
import hexDecoder from "../../../src/features/developer/hex-decoder";
import base32 from "../../../src/features/developer/base32-encoder";
import rot13 from "../../../src/features/developer/rot13";
import morse from "../../../src/features/developer/morse-code";
import regexTester from "../../../src/features/developer/regex-tester";
import { runDeveloperTool } from "../../../src/features/developer/helpers/shared";
import semver from "../../../src/features/developer/semver-calculator";
import subnet from "../../../src/features/developer/subnet-calculator";
import cron from "../../../src/features/developer/cron-helper";
import urlParser from "../../../src/features/developer/url-parser";
import urlCleaner from "../../../src/features/developer/url-cleaner";
import curlGenerator from "../../../src/features/developer/curl-generator";
import fetchGenerator from "../../../src/features/developer/fetch-generator";
import curlConverter from "../../../src/features/developer/curl-converter";
import sqlFormatter from "../../../src/features/developer/sql-formatter";
import xmlFormatter from "../../../src/features/developer/xml-formatter";
import htmlFormatter from "../../../src/features/developer/html-formatter";
import playground from "../../../src/features/developer/javascript-playground";
import timestamp from "../../../src/features/developer/timestamp-converter";
import nanoid from "../../../src/features/developer/nanoid-generator";
import httpStatus from "../../../src/features/developer/http-status";
import mime from "../../../src/features/developer/mime-lookup";
import userAgent from "../../../src/features/developer/user-agent";

function ctx(): ToolRunContext {
  return { signal: new AbortController().signal, onProgress: vi.fn() };
}

describe("developer tools", () => {
  it("round-trips Base64, hex, Base32, ROT13 and Morse", async () => {
    const encoded = await base64({ text: "héllo ✓" }, ctx());
    expect((await base64Decode({ text: encoded.text }, ctx())).text).toBe("héllo ✓");
    const hex = await hexEncoder({ text: "AB" }, ctx());
    expect(hex.text).toBe("4142");
    expect((await hexDecoder({ text: "4142" }, ctx())).text).toBe("AB");
    expect((await base32({ text: "foo" }, ctx())).text).toBe("MZXW6===");
    expect((await base32({ text: "MZXW6===", options: { direction: "decode" } }, ctx())).text).toBe("foo");
    expect((await rot13({ text: "Hello" }, ctx())).text).toBe("Uryyb");
    expect((await morse({ text: "SOS" }, ctx())).text).toBe("... --- ...");
    await expect(hexDecoder({ text: "abc" }, ctx())).rejects.toThrow("Invalid hex");
  });

  it("finds regex matches and groups", async () => {
    const result = await regexTester({ text: "a1 b22", options: { pattern: "([a-z])(\\d+)", flags: "g" } }, ctx());
    expect(result.json).toMatchObject({ matches: [
      { index: 0, match: "a1", groups: ["a", "1"] },
      { index: 3, match: "b22", groups: ["b", "22"] },
    ] });
    await expect(regexTester({ text: "a", options: { pattern: "[" } }, ctx())).rejects.toThrow("Invalid regular expression");
  });

  it("decodes a JWT header and payload and verifies an HMAC signature", async () => {
    const encoder = new TextEncoder();
    const b64 = (value: unknown) => btoa(String.fromCharCode(...encoder.encode(JSON.stringify(value)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const header = b64({ alg: "HS256", typ: "JWT" });
    const payload = b64({ sub: "123", exp: 4102444800 });
    const key = await crypto.subtle.importKey("raw", encoder.encode("secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(`${header}.${payload}`))))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const result = await runDeveloperTool("jwt-decoder", { text: `${header}.${payload}.${signature}`, options: { secret: "secret" } }, ctx());
    expect(result.json).toMatchObject({ payload: { sub: "123" }, verification: { valid: true } });
    const bad = await runDeveloperTool("jwt-decoder", { text: `${header}.${payload}.xxxx`, options: { secret: "secret" } }, ctx());
    expect(bad.json).toMatchObject({ verification: { valid: false } });
  });

  it("parses, compares and bumps semantic versions", async () => {
    expect((await semver({ text: "1.2.3", options: { bump: "minor", compare: "1.2.2", range: "^1.0.0" } }, ctx())).json).toMatchObject({ bumped: "1.3.0", comparison: 1, satisfies: true });
  });

  it("calculates IPv4 subnets", async () => {
    const result = await subnet({ text: "192.168.1.130/24" }, ctx());
    expect(result.json).toMatchObject({ network: "192.168.1.0/24", broadcast: "192.168.1.255", firstHost: "192.168.1.1", hostCount: 254 });
  });

  it("explains cron and previews future runs", async () => {
    const result = await cron({ text: "0 9 * * 1-5", options: { count: 2 } }, ctx());
    expect(result.text).toContain("minute: 0");
    expect((result.json as { nextRuns: string[] }).nextRuns.length).toBe(2);
  });

  it("parses and cleans URLs and builds request code", async () => {
    expect((await urlParser({ text: "https://u:p@example.com:8080/a/b?q=1#f" }, ctx())).json).toMatchObject({ hostname: "example.com", port: "8080", pathname: "/a/b" });
    expect((await urlCleaner({ text: "https://example.com/a?utm_source=x&id=1" }, ctx())).text).toBe("https://example.com/a?id=1");
    const curlText = await curlGenerator({ options: { url: "https://example.com", method: "POST", body: "{}" } }, ctx());
    expect(curlText.text).toContain("curl -X POST");
    const converted = await curlConverter({ text: curlText.text, options: { target: "fetch" } }, ctx());
    expect(converted.text).toContain("fetch(");
    const fetchCode = await fetchGenerator({ options: { url: "https://example.com", method: "GET" } }, ctx());
    expect(fetchCode.text).toContain("await fetch");
  });

  it("formats SQL, XML and HTML", async () => {
    expect((await sqlFormatter({ text: "select a,b from t where a=1" }, ctx())).text!.toLowerCase()).toContain("select");
    expect((await xmlFormatter({ text: "<a><b>1</b></a>" }, ctx())).text).toContain("<b>");
    expect((await htmlFormatter({ text: "<div><p>Hi</p></div>" }, ctx())).text).toContain("<p>");
  });

  it("builds a sandboxed playground with no top-level DOM access", async () => {
    const result = await playground({ text: "console.log(1+1)" }, ctx());
    expect(result.html).toContain("sandbox=\"allow-scripts\"");
    expect(result.notice).toContain("No network");
  });

  it("converts timestamps and generates random ids", async () => {
    expect((await timestamp({ text: "1700000000" }, ctx())).json).toMatchObject({ iso: "2023-11-14T22:13:20.000Z" });
    const ids = (await nanoid({ options: { length: 10, count: 3 } }, ctx())).json as string[];
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toHaveLength(10);
  });

  it("looks up HTTP and MIME references and parses user agents", async () => {
    expect((await httpStatus({ options: { query: "404" } }, ctx())).text).toContain("Not Found");
    expect((await mime({ text: "webp" }, ctx())).text).toContain("image/webp");
    expect((await userAgent({ text: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36" }, ctx())).json).toMatchObject({ browser: "Chrome", os: "macOS" });
  });
});
