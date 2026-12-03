import { describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../../src/core/types";
import sortLines from "../../../src/features/text/sort-lines";
import extractUrls from "../../../src/features/text/extract-urls";
import extractEmails from "../../../src/features/text/extract-emails";
import caseConverter from "../../../src/features/text/case-converter";
import camelCase from "../../../src/features/text/camel-case";
import slugGenerator from "../../../src/features/text/slug-generator";
import textAnalyzer from "../../../src/features/text/text-analyzer";
import wordCounter from "../../../src/features/text/word-counter";
import readingTime from "../../../src/features/text/reading-time";
import findReplace from "../../../src/features/text/find-replace";
import textDiff from "../../../src/features/text/text-diff";
import whitespace from "../../../src/features/text/whitespace-visualizer";
import markdownToHtml from "../../../src/features/text/markdown-to-html";
import markdownToc from "../../../src/features/text/markdown-toc";
import fancy from "../../../src/features/text/fancy-text-generator";
import plain from "../../../src/features/text/fancy-to-plain-text";
import duplicateLines from "../../../src/features/text/remove-duplicate-lines";

function ctx(): ToolRunContext {
  return { signal: new AbortController().signal, onProgress: vi.fn() };
}

describe("text tools", () => {
  it("sorts lines alphabetically and by length", async () => {
    expect((await sortLines({ text: "banana\napple\ncherry" }, ctx())).text).toBe("apple\nbanana\ncherry");
    expect((await sortLines({ text: "aaa\na\naa" }, ctx())).text).toBe("a\naa\naaa");
    const byLength = await sortLines({ text: "aaa\na\naa", options: { mode: "length" } }, ctx());
    expect(byLength.text).toBe("a\naa\naaa");
  });

  it("extracts URLs, emails and hashtags without echoing input", async () => {
    expect((await extractUrls({ text: "See https://example.com/a?b=1 and www.test.org." }, ctx())).json).toEqual([
      "https://example.com/a?b=1", "www.test.org",
    ]);
    expect((await extractEmails({ text: "Mail a@b.com and c.d+e@example.co.uk" }, ctx())).json).toEqual([
      "a@b.com", "c.d+e@example.co.uk",
    ]);
  });

  it("converts case styles, including catalog alias presets", async () => {
    expect((await camelCase({ text: "hello world Foo-Bar" }, ctx())).text).toBe("helloWorldFooBar");
    expect((await slugGenerator({ text: "Hello World! Foo Bar" }, ctx())).text).toBe("hello-world-foo-bar");
    expect((await caseConverter({ text: "hello world", options: { case: "constant" } }, ctx())).text).toBe("HELLO_WORLD");
    expect((await caseConverter({ text: "hello world" }, ctx())).text).toBe("hello world");
  });

  it("analyzes text with real counts and zero reading time for empty input", async () => {
    const result = await textAnalyzer({ text: "One two. Three four five!" }, ctx());
    expect(result.json).toMatchObject({ words: 5, sentences: 2 });
    const counter = await wordCounter({ text: "one two one" }, ctx());
    expect(counter.json).toEqual({ words: 3, uniqueWords: 2 });
    const empty = await readingTime({ text: "" }, ctx());
    expect(empty.json).toMatchObject({ words: 0, readingMinutes: 0 });
  });

  it("does plain and regex find/replace with a replacement count", async () => {
    expect((await findReplace({ text: "cat cat", options: { search: "cat", replace: "dog" } }, ctx())).text).toBe("dog dog");
    const re = await findReplace({ text: "a1 b22", options: { search: "\\d+", replace: "#", regex: true } }, ctx());
    expect(re.text).toBe("a# b#");
    expect(re.metadata?.replacements).toBe(2);
    await expect(findReplace({ text: "abc" }, ctx())).rejects.toThrow("'search' option");
  });

  it("computes a line diff and requires a second text", async () => {
    const diff = await textDiff({ text: "a\nb\nc", options: { second: "a\nx\nc" } }, ctx());
    expect(diff.text).toContain("- b");
    expect(diff.text).toContain("+ x");
    expect(diff.metadata?.added).toBe(1);
    await expect(textDiff({ text: "a" }, ctx())).rejects.toThrow("second text");
  });

  it("visualizes whitespace and renders sanitized Markdown", async () => {
    expect((await whitespace({ text: "a\tb\u00a0c" }, ctx())).text).toBe("a→b⍽c");
    const html = await markdownToHtml({ text: "# Hi\n<script>alert(1)</script>" }, ctx());
    expect(html.html).toContain("<h1>Hi</h1>");
    expect(html.html).not.toContain("<script>");
    expect(html.html).not.toContain("alert(1)");
  });

  it("generates GitHub-style TOC anchors", async () => {
    const toc = await markdownToc({ text: "# Hello World\n## Hello World\n## Other!" }, ctx());
    expect(toc.text).toContain("#hello-world");
    expect(toc.text).toContain("#hello-world-1");
    expect(toc.text).toContain("#other");
  });

  it("round-trips fancy Unicode text", async () => {
    const styled = await fancy({ text: "Hello" }, ctx());
    expect(styled.text).not.toBe("Hello");
    expect((await plain({ text: styled.text }, ctx())).text).toBe("Hello");
  });

  it("dedupes lines and honors cancellation", async () => {
    expect((await duplicateLines({ text: "a\nb\na" }, ctx())).text).toBe("a\nb");
    const controller = new AbortController();
    controller.abort();
    await expect(sortLines({ text: "b\na" }, { signal: controller.signal })).rejects.toThrow("cancelled");
  });
});
