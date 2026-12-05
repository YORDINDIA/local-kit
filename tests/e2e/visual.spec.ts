import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const SHOTS = join(process.cwd(), "tests/e2e/.results/screenshots");
mkdirSync(SHOTS, { recursive: true });

const SIZES = [
  ["1440x900", 1440, 900],
  ["1024x768", 1024, 768],
  ["768x1024", 768, 1024],
  ["390x844", 390, 844],
] as const;
const PAGES = [
  ["home", "/"],
  ["category", "/images/"],
  ["tool", "/tools/json-studio/"],
] as const;

async function layoutReport(page: Page) {
  await page.evaluate(async () => {
    for (const image of Array.from(document.querySelectorAll("img"))) {
      image.loading = "eager";
      if (!image.complete) await new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
    }
    await document.fonts.ready;
  });
  return page.evaluate(() => {
    const wrap = document.querySelector('[data-qa="content"]') as HTMLElement | null;
    const style = wrap ? getComputedStyle(wrap) : null;
    const images = Array.from(document.querySelectorAll("img"));
    const sections = Array.from(document.querySelectorAll("main section"));
    const aboveFold = sections.filter((node) => {
      const rect = (node as HTMLElement).getBoundingClientRect();
      return rect.top < window.innerHeight && rect.height > 80;
    });
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      paddingLeft: Number.parseFloat(style?.paddingLeft ?? "0"),
      paddingRight: Number.parseFloat(style?.paddingRight ?? "0"),
      images: images.length,
      brokenImages: images.filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.getAttribute("src") ?? ""),
      sectionsAboveFold: aboveFold.length,
      firstSectionHeight: Math.round((aboveFold[0] as HTMLElement | undefined)?.getBoundingClientRect().height ?? 0),
    };
  });
}

for (const [sizeName, width, height] of SIZES) {
  for (const [pageName, path] of PAGES) {
    test(`visual ${pageName} at ${sizeName}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first()).toBeVisible();
      const report = await layoutReport(page);
      await page.screenshot({ path: join(SHOTS, `${pageName}-${sizeName}.png`) });
      expect(report.brokenImages, `${pageName} ${sizeName} broken images: ${report.brokenImages.join(", ")}`).toEqual([]);
      expect(report.scrollWidth, `${pageName} ${sizeName} horizontal spill: ${report.scrollWidth} > ${report.clientWidth}`).toBeLessThanOrEqual(report.clientWidth + 1);
      expect(Math.abs(report.paddingLeft - report.paddingRight), `${pageName} ${sizeName} unequal content edges: ${report.paddingLeft} vs ${report.paddingRight}`).toBeLessThanOrEqual(2);
      console.log(`VISUAL ${pageName} ${sizeName}: ${JSON.stringify(report)}`);
    });
  }
}

test("hover and press motion are present and reduced motion disables them", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-qa="universal-drop"]')).toBeVisible();
  const normal = await page.evaluate(() => {
    const card = document.querySelector('[data-qa="card-lift"]') as HTMLElement | null;
    const button = document.querySelector(".btn--primary") as HTMLElement | null;
    return {
      cardTransition: card ? getComputedStyle(card).transitionDuration : "missing",
      buttonTransition: button ? getComputedStyle(button).transitionDuration : "missing",
    };
  });
  expect(normal.cardTransition, "card must have hover transition").not.toBe("0s");
  expect(normal.buttonTransition, "button must have hover/press transition").not.toBe("0s");

  const card = page.locator('[data-qa="card-lift"]').first();
  const before = await card.evaluate((node) => getComputedStyle(node).transform);
  await card.hover();
  await page.waitForTimeout(260);
  const after = await card.evaluate((node) => getComputedStyle(node).transform);
  expect(after, `hover transform did not change (${before} -> ${after})`).not.toBe(before);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");
  await expect(page.locator('[data-qa="card-lift"]').first()).toBeVisible();
  const reduced = await page.evaluate(() => {
    const card = document.querySelector('[data-qa="card-lift"]') as HTMLElement | null;
    return card ? getComputedStyle(card).transitionDuration : "missing";
  });
  expect(Number.parseFloat(reduced), `reduced motion transition ${reduced}`).toBeLessThanOrEqual(0.001);
});
