import { expect, test, type Page } from "@playwright/test";
import { runTool, type ToolInput } from "./export-helpers";

// Wpm on the nine text counters.
// focus=reading routes to reading-time (runTextAlias, text/helpers/shared.ts). reading-time reads wpm.
// Two runs at wpm 200 and wpm 100 with focus=reading. The Reading line must change.

const SLUGS = ["word-counter","text-analyzer","character-counter","duplicate-word-finder","repeated-phrase-finder","sentence-counter","paragraph-counter","line-counter","social-character-counter"];
const SAMPLE = Array.from({ length: 300 }, (_, i) => "word" + (i % 17) + " alpha beta gamma.").join(" ");

async function readingLine(page: Page, id: string, wpm: string): Promise<string> {
  const tool = { id, input: "text", accepts: null, multiple: false } as ToolInput;
  await runTool(page, tool, { text: SAMPLE, options: { focus: "reading", wpm } });
  const body = await page.locator("body").innerText();
  const match = body.match(/Reading: [0-9.]+ min/);
  return match ? match[0] : "NONE";
}

for (const id of SLUGS) {
  test(id + ": wpm changes the Reading line when focus is reading", async ({ page }) => {
    test.setTimeout(180000);
    const at200 = await readingLine(page, id, "200");
    const at100 = await readingLine(page, id, "100");
    expect(at200, "focus=reading must print a Reading line").not.toBe("NONE");
    expect(at100, "wpm 100 must change the Reading line").not.toBe(at200);
  });
}
