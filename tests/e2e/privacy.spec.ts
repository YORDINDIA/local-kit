import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { isSameOriginRequest } from "./utils";

const ORIGIN = "http://127.0.0.1:4173";

function recordRequests(context: BrowserContext, page: Page) {
  const seen: string[] = [];
  const onRequest = (request: { url: () => string }) => seen.push(request.url());
  context.on("request", onRequest);
  page.on("request", onRequest);
  return {
    seen,
    stop: () => {
      context.off("request", onRequest);
      page.off("request", onRequest);
    },
  };
}

function external(seen: string[]): string[] {
  return [...new Set(seen.filter((url) => !isSameOriginRequest(url, ORIGIN)))];
}

for (const [label, path] of [
  ["home", "/"],
  ["text tool", "/tools/word-counter/"],
  ["image tool", "/tools/image-resize/"],
  ["PDF tool", "/tools/pdf-merge/"],
] as const) {
  test(`zero external network requests on ${label} (${path})`, async ({ page, context }) => {
    const requests = recordRequests(context, page);
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForTimeout(1800);
    const bad = external(requests.seen);
    expect(bad, `${label}: external requests ${bad.join(", ")}`).toEqual([]);
    expect(requests.seen.length, `${label}: expected same-origin asset requests`).toBeGreaterThan(0);
    requests.stop();
  });
}

test("HTTP Client sends no request without explicit user action", async ({ page, context }) => {
  const requests = recordRequests(context, page);
  await page.goto("/tools/http-client/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1")).toContainText("HTTP Client");
  await page.waitForTimeout(1500);
  let bad = external(requests.seen);
  expect(bad, `passive load sent ${bad.join(", ")}`).toEqual([]);

  const area = page.locator('[data-qa="tool-input"]').first();
  if (await area.count()) await area.fill("https://example.invalid/api?q=1");
  await page.locator('[data-qa="tool-run"]').first().click();
  await page.waitForFunction(() => {
    const pane = document.querySelector('[data-qa="tool-output"]');
    return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
  }, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  bad = external(requests.seen);
  expect(bad, `explicit Run sent ${bad.join(", ")}`).toEqual([]);
  const output = await page.locator('[data-qa="tool-output"]').innerText();
  expect(output, "HTTP Client must produce generated request code, not a stub").toMatch(/fetch\(|curl|axios|Request/);
  requests.stop();
});

test("no third-party origins appear in the built HTML shell", async ({ page }) => {
  const requests = recordRequests(contextOf(page), page);
  await page.goto("/", { waitUntil: "networkidle" });
  const bad = external(requests.seen);
  expect(bad).toEqual([]);
  requests.stop();
});

function contextOf(page: Page): BrowserContext {
  return page.context();
}
