import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const AXE_PATH = resolve(process.cwd(), "node_modules/axe-core/axe.min.js");
const TARGETS = [
  ["home", "/"],
  ["category", "/images/"],
  ["tool", "/tools/json-studio/"],
  ["settings", "/settings/"],
] as const;

interface Violation {
  id: string;
  impact: string;
  help: string;
  nodes: Array<{ target: string[]; summary: string }>;
}

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.goto("/settings/", { waitUntil: "domcontentloaded" });
  if (theme === "light") {
    await page.locator('.segmented[aria-label="Theme"] button', { hasText: "light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  }
  if (theme === "dark") {
    await page.locator('.segmented[aria-label="Theme"] button', { hasText: "dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  }
}

async function axeScan(page: Page, label: string, path: string): Promise<Violation[]> {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  // Let theme/font transitions settle; axe samples computed colours during
  // a transition can report transient contrast failures.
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

for (const theme of ["light", "dark"] as const) {
  for (const [label, path] of TARGETS) {
    test(`axe WCAG A/AA: ${label} in ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      await axeScan(page, `${label}/${theme}`, path);
    });
  }
}
