// Extended axe scan and keyboard focus check.
//
// Pages: home, one category, one generic tool, one surface tool, Settings, Contact,
// the command palette open on home, and the 404 route.
// Rule sets: wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice (tag run),
// plus explicit rules: landmark-one-main, region, landmark-unique, bypass,
// page-has-heading-one, focus-order-semantics (rule run).
// Keyboard: Tab through the first 15 stops on home. Each stop must show an outline or a box-shadow.
//
// Ratchet: fixtures/axe-baseline.json holds today's counts per page and rule.
// The spec fails when a page has more nodes for a rule than the baseline allows, or a new rule.
// Fixed violations are logged, not failed. Set WRITE_AXE_BASELINE=1 to rewrite the baseline.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { QA } from "./export-helpers";

const AXE_PATH = fileURLToPath(new URL("../../node_modules/axe-core/axe.min.js", import.meta.url));
const BASELINE_PATH = fileURLToPath(new URL("./fixtures/axe-baseline.json", import.meta.url));
const FOCUS_RULE = "focus-indicator";
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"];
const RULES = ["landmark-one-main", "region", "landmark-unique", "bypass", "page-has-heading-one", "focus-order-semantics"];

const PAGES: Array<{ label: string; path: string; prepare?: (page: Page) => Promise<void>; noHeading?: boolean }> = [
  { label: "home", path: "/" },
  { label: "category", path: "/images/" },
  { label: "generic-tool", path: "/tools/word-counter/" },
  { label: "surface-tool", path: "/tools/keyboard-tester/" },
  { label: "settings", path: "/settings/" },
  { label: "contact", path: "/contact/" },
  {
    label: "command-palette",
    path: "/",
    prepare: async (page) => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(page.locator('[data-qa="palette"]').first()).toBeVisible({ timeout: 5000 });
      await expect(page.locator('[data-qa="palette"] input').first()).toHaveValue("");
      await settleAnimations(page);
    },
  },
  // The not-found view has no h1 on the build today (see the not-found view test below). Measure it as is.
  { label: "not-found", path: "/this-route-does-not-exist/", noHeading: true },
];

interface Node { target: string[]; summary: string }
interface Violation { id: string; impact: string | null | undefined; help: string; nodes: Node[] }
type Baseline = { axeVersion: string; rules: Record<string, Record<string, number>> };

function readBaseline(): Baseline {
  return JSON.parse(readFileSync(BASELINE_PATH, "utf8")) as Baseline;
}

// Wait for finite animations (palette enter, fades) to finish. Infinite pulses are ignored.
async function settleAnimations(page: Page) {
  await page.waitForFunction(() => document.getAnimations()
    .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
    .every((a) => a.playState === "finished"), undefined, { timeout: 5000 });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

async function prepare(page: Page, path: string, prepare?: (page: Page) => Promise<void>, noHeading = false) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  if (!noHeading) await expect(page.locator("h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  if (prepare) await prepare(page);
  await page.addScriptTag({ path: AXE_PATH });
}

async function runAxe(page: Page): Promise<Violation[]> {
  const raw = await page.evaluate(async ({ tags, rules }) => {
    const api = (window as unknown as { axe: { run: (ctx: Document, opts: unknown) => Promise<{ violations: Array<{ id: string; impact?: string | null; help: string; nodes: Array<{ target: string[]; failureSummary?: string }> }> }> } }).axe;
    const byTags = await api.run(document, { runOnly: { type: "tag", values: tags } });
    const byRules = await api.run(document, { runOnly: { type: "rule", values: rules } });
    return [...byTags.violations, ...byRules.violations].map((v) => ({
      id: v.id, impact: v.impact, help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary ?? "" })),
    }));
  }, { tags: TAGS, rules: RULES });
  // Merge duplicate rule results from the two runs. Keep one entry per rule and target.
  const merged = new Map<string, Violation>();
  for (const v of raw) {
    const existing = merged.get(v.id);
    if (!existing) { merged.set(v.id, { ...v }); continue; }
    const seen = new Set(existing.nodes.map((n) => n.target.join(" ")));
    for (const node of v.nodes) if (!seen.has(node.target.join(" "))) existing.nodes.push(node);
  }
  return [...merged.values()];
}

async function focusStops(page: Page, count = 15) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1").first()).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const stops: Array<{ index: number; tag: string; role: string; name: string; outline: string; boxShadow: string; pass: boolean }> = [];
  for (let index = 1; index <= count; index += 1) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      const outlineOk = parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== "none";
      const shadowOk = cs.boxShadow !== "none" && cs.boxShadow !== "";
      return {
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role") ?? "",
        name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 60),
        outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
        boxShadow: cs.boxShadow,
        pass: outlineOk || shadowOk,
      };
    });
    stops.push({ index, ...(stop ?? { tag: "none", role: "", name: "", outline: "", boxShadow: "", pass: false }) });
  }
  return stops;
}

test.describe("axe rule sets", () => {
  for (const target of PAGES) {
    test(`axe extended: ${target.label} (${target.path})`, async ({ page }, testInfo) => {
      await prepare(page, target.path, target.prepare, target.noHeading);
      const violations = await runAxe(page);
      const counts: Record<string, number> = {};
      for (const v of violations) counts[v.id] = v.nodes.length;
      const baseline = readBaseline();
      if (process.env.WRITE_AXE_BASELINE === "1") {
        baseline.rules[target.label] = counts;
        writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 1) + "\n");
        return;
      }
      const allowed = baseline.rules[target.label] ?? {};
      const newer: string[] = [];
      for (const [rule, nodes] of Object.entries(counts)) {
        const cap = allowed[rule] ?? 0;
        if (nodes > cap) newer.push(`${rule}: ${nodes} nodes (baseline ${cap})`);
      }
      const fixed = Object.keys(allowed).filter((rule) => !(rule in counts));
      if (fixed.length) testInfo.annotations.push({ type: "fixed-violations", description: `${target.label}: ${fixed.join(", ")}` });
      const detail = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join(" | ");
      expect(newer, `${target.label} new axe violations. ${detail}`).toEqual([]);
    });
  }

  test("not-found view: heading and home link", async ({ page }) => {
    test.fail(true, "The not-found view is not built yet");
    await page.goto("/this-route-does-not-exist/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").filter({ hasText: /not found|page not found|404/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
  });

  test("keyboard focus indicator on the first 15 stops of home", async ({ page }, testInfo) => {
    const stops = await focusStops(page, 15);
    testInfo.annotations.push({ type: "focus-stops", description: JSON.stringify(stops) });
    const failing = stops.filter((stop) => !stop.pass);
    const baseline = readBaseline();
    if (process.env.WRITE_AXE_BASELINE === "1") {
      baseline.rules.home = { ...(baseline.rules.home ?? {}), [FOCUS_RULE]: failing.length };
      writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 1) + "\n");
      return;
    }
    const allowed = baseline.rules.home?.[FOCUS_RULE] ?? 0;
    expect(failing.length, `focus stops without indicator: ${failing.map((s) => `#${s.index} ${s.tag} "${s.name}"`).join("; ")}`).toBeLessThanOrEqual(allowed);
  });
});
