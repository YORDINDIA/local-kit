import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const AXE_PATH = resolve(process.cwd(), "node_modules/axe-core/axe.min.js");
const PAGES = ["settings", "privacy", "shortcuts", "favorites", "recent", "contact"] as const;
const LOCALES = [
  { code: "en", prefix: "" },
  { code: "ar", prefix: "/ar" },
] as const;
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

interface Violation {
  id: string;
  impact: string;
  help: string;
  nodes: Array<{ target: string[]; summary: string }>;
}

async function axeScan(page: Page, label: string, path: string): Promise<Violation[]> {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  // Let theme and font transitions settle before axe samples colours.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  await page.addScriptTag({ path: AXE_PATH });
  const violations = await page.evaluate(async () => {
    const api = (window as unknown as {
      axe: { run: (context: Document, options: unknown) => Promise<{ violations: Array<{ id: string; impact: string; help: string; nodes: Array<{ target: string[]; failureSummary?: string }> }> }> };
    }).axe;
    const result = await api.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary ?? "" })),
    }));
  });
  const details = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join(" | ");
  expect(violations, `${label} ${path} axe violations: ${details}`).toEqual([]);
  return violations;
}

// Search pill: the visible shortcut and the accessible name must match on each platform.
async function readSearchPill(page: Page) {
  const pill = page.locator(".search-pill");
  await expect(pill).toBeVisible();
  const label = await pill.getAttribute("aria-label");
  const placeholder = (await pill.locator("span").last().textContent())?.trim();
  const key = (await pill.locator("kbd").textContent())?.trim();
  return { label, visible: `${placeholder} ${key}`, key };
}

test.describe("search shortcut label", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("Apple platform shows the Command glyph", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const apple = await page.evaluate(() => /Mac|iPhone|iPad|iPod/.test(navigator.platform));
    const pill = await readSearchPill(page);
    expect(pill.label).toBe(pill.visible);
    expect(pill.key).toBe(apple ? "⌘K" : "Ctrl K");
  });

  test("non-Apple platform shows Ctrl K", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "platform", { get: () => "Win32", configurable: true });
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const pill = await readSearchPill(page);
    expect(pill.key).toBe("Ctrl K");
    expect(pill.label).toBe(pill.visible);
  });
});

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport });
    for (const locale of LOCALES) {
      for (const name of PAGES) {
        test(`axe WCAG A/AA: ${name} ${locale.code} ${viewport.width}px`, async ({ page }) => {
          await axeScan(page, `${name}/${locale.code}/${viewport.width}`, `${locale.prefix}/${name}/`);
        });
      }
    }
  });
}
