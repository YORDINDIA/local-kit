import { expect, test, type Page } from "@playwright/test";
import { downloadFormat } from "./export-helpers";
import { asFilePayload, expectClean, gotoClean, pdfFixture, textFixture } from "./utils";

// Controls. One row per tool that gained a control or a new input kind.
// The password and secret values are unique strings. The tests search storage and logs for them.
const PASSWORD = "lane-h-P4-password-7319";
const MESSAGE = "Hello from local.kit";
const RUN = '[data-qa="tool-run"]';
const INPUT = '[data-qa="tool-input"]';
const FILE_INPUT = '[data-qa="tool-file-input"]';
const OUTPUT = '[data-qa="tool-output"]';
const ACTIONS = '[data-qa="tool-output-actions"]';
const ERROR = '[data-qa="tool-error"]';

async function run(page: Page): Promise<void> {
  await page.locator(RUN).first().click();
  await expect(page.locator(`${ACTIONS}, ${ERROR}`).first()).toBeVisible({ timeout: 30000 });
}

async function resultText(page: Page): Promise<string> {
  const pre = page.locator(`${OUTPUT} pre`);
  if (await pre.count()) return (await pre.first().textContent()) ?? "";
  return (await page.locator(OUTPUT).first().textContent()) ?? "";
}

function headerAlg(token: string): string {
  try {
    return JSON.parse(Buffer.from(token.trim().split(".")[0], "base64url").toString()).alg ?? "";
  } catch {
    return "";
  }
}

async function storeDump(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const dump: string[] = [];
    for (const key of Object.keys(localStorage)) dump.push(`ls:${key}=${localStorage.getItem(key) ?? ""}`);
    for (const key of Object.keys(sessionStorage)) dump.push(`ss:${key}=${sessionStorage.getItem(key) ?? ""}`);
    const databases = (await indexedDB.databases?.()) ?? [];
    for (const info of databases) {
      if (!info.name) continue;
      const db: IDBDatabase = await new Promise((resolve, reject) => {
        const request = indexedDB.open(info.name as string);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      for (const store of Array.from(db.objectStoreNames)) {
        const values: unknown = await new Promise((resolve, reject) => {
          const request = db.transaction(store, "readonly").objectStore(store).getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        dump.push(`idb:${info.name}/${store}=${JSON.stringify(values)}`);
      }
      db.close();
    }
    return dump.join("\n");
  });
}

test("encrypt-text: password is the key and is never stored or logged", async ({ page }) => {
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));
  page.on("pageerror", (error) => logs.push(error.message));
  const watch = await gotoClean(page, "/tools/encrypt-text/", "encrypt-text");
  await page.locator(INPUT).fill(MESSAGE);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await run(page);
  const cipher = (await resultText(page)).trim();
  expect(cipher, "ciphertext is Base64").toMatch(/^[A-Za-z0-9+/=]{20,}$/);
  expect(cipher, "ciphertext hides the message").not.toContain("Hello");
  await page.waitForTimeout(1000);
  expect(await storeDump(page), "storage must not hold the password").not.toContain(PASSWORD);
  expect(logs.join("\n"), "console must not log the password").not.toContain(PASSWORD);
  expect(page.url(), "URL must not carry the password").not.toContain(PASSWORD);
  expectClean(watch, "encrypt-text");
});

test("decrypt-text: round trip returns the input, wrong password shows an error", async ({ page }) => {
  await gotoClean(page, "/tools/encrypt-text/", "encrypt-text");
  await page.locator(INPUT).fill(MESSAGE);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await run(page);
  const cipher = (await resultText(page)).trim();

  const watch = await gotoClean(page, "/tools/decrypt-text/", "decrypt-text");
  await page.locator(INPUT).fill(cipher);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain(MESSAGE);

  await page.getByLabel("Password", { exact: true }).fill(`wrong-${PASSWORD}`);
  await run(page);
  await expect(page.locator(ERROR), "wrong password must show an error").toBeVisible({ timeout: 30000 });
  expectClean(watch, "decrypt-text");
});

test("jwt-generator: secret and algorithm change the signed token", async ({ page }) => {
  const watch = await gotoClean(page, "/tools/jwt-generator/", "jwt-generator");
  await page.locator(INPUT).fill('{"sub":"lane-h","iat":1700000000}');
  await page.getByLabel("Signing secret", { exact: true }).fill(PASSWORD);
  await run(page);
  await expect.poll(async () => headerAlg(await resultText(page)), { timeout: 30000 }).toBe("HS256");
  const hs256 = (await resultText(page)).trim();

  await page.getByLabel("Algorithm", { exact: true }).selectOption("HS512");
  await run(page);
  await expect.poll(async () => headerAlg(await resultText(page)), { timeout: 30000 }).toBe("HS512");
  const hs512 = (await resultText(page)).trim();
  expect(hs512, "algorithm changes the token").not.toBe(hs256);

  await page.getByLabel("Signing secret", { exact: true }).fill(`other-${PASSWORD}`);
  await run(page);
  await expect.poll(async () => (await resultText(page)).trim(), { timeout: 30000 }).not.toBe(hs512);
  expect(await storeDump(page), "storage must not hold the secret").not.toContain(PASSWORD);
  expectClean(watch, "jwt-generator");
});

test("password is absent from storage and console after encrypt, decrypt and jwt runs", async ({ page }) => {
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));
  page.on("pageerror", (error) => logs.push(error.message));
  await gotoClean(page, "/tools/encrypt-text/", "encrypt-text");
  await page.locator(INPUT).fill(MESSAGE);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await run(page);
  const cipher = (await resultText(page)).trim();

  await gotoClean(page, "/tools/decrypt-text/", "decrypt-text");
  await page.locator(INPUT).fill(cipher);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain(MESSAGE);

  await gotoClean(page, "/tools/jwt-generator/", "jwt-generator");
  await page.locator(INPUT).fill('{"sub":"lane-h","iat":1700000000}');
  await page.getByLabel("Signing secret", { exact: true }).fill(PASSWORD);
  await run(page);
  await expect.poll(async () => headerAlg(await resultText(page)), { timeout: 30000 }).toBe("HS256");

  await page.waitForTimeout(1000);
  expect(await storeDump(page), "localStorage, sessionStorage and IndexedDB must not hold the password").not.toContain(PASSWORD);
  expect(logs.join("\n"), "console messages must not contain the password").not.toContain(PASSWORD);
});

test("query-string-builder: space encoding select changes the output", async ({ page }) => {
  const watch = await gotoClean(page, "/tools/query-string-builder/", "query-string-builder");
  await page.locator(INPUT).fill("a=1\nb=hello world");
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("b=hello+world");
  await page.getByLabel("Space encoding", { exact: true }).selectOption("%20");
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("b=hello%20world");
  expectClean(watch, "query-string-builder");
});

test("utm-builder: lowercase checkbox changes mixed-case values", async ({ page }) => {
  const watch = await gotoClean(page, "/tools/utm-builder/", "utm-builder");
  await expect(page.locator(INPUT)).toHaveAttribute("placeholder", "source=newsletter\nmedium=email\ncampaign=spring-sale");
  await page.locator(INPUT).fill("url=https://example.com/page\nsource=Newsletter\nmedium=Email\ncampaign=Spring Sale");
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("utm_source=Newsletter");
  await page.getByLabel("Lowercase values", { exact: true }).check();
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("utm_source=newsletter");
  expect(await resultText(page)).toContain("utm_campaign=spring+sale");
  expectClean(watch, "utm-builder");
});

test("conventional-commit: type select changes the header", async ({ page }) => {
  const watch = await gotoClean(page, "/tools/conventional-commit/", "conventional-commit");
  await expect(page.locator(INPUT)).toHaveAttribute("placeholder", "feat: add login page");
  await page.locator(INPUT).fill("add parser");
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("feat: add parser");
  await page.getByLabel("Type", { exact: true }).selectOption("fix");
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("fix: add parser");
  expectClean(watch, "conventional-commit");
});

test("hex-viewer: file input dumps bytes, txt and json downloads are real files", async ({ page }) => {
  const watch = await gotoClean(page, "/tools/hex-viewer/", "hex-viewer");
  await page.locator(FILE_INPUT).setInputFiles(asFilePayload(textFixture("sample.txt", "ABC")));
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 30000 }).toContain("41 42 43");
  const txt = await downloadFormat(page, "txt");
  expect(txt.bytes.toString("utf8"), "txt download holds the dump").toContain("41 42 43");
  const json = await downloadFormat(page, "json");
  expect(JSON.parse(json.bytes.toString("utf8")).size, "json download holds the file size").toBe(3);
  expectClean(watch, "hex-viewer");
});

test("pdf-compare: two real PDFs are compared; downloads are real files", async ({ page }) => {
  const a = await pdfFixture(2, "a.pdf");
  const b = await pdfFixture(3, "b.pdf");
  const watch = await gotoClean(page, "/tools/pdf-compare/", "pdf-compare");
  await page.locator(FILE_INPUT).setInputFiles([asFilePayload(a), asFilePayload(b)]);
  await run(page);
  // The UI shows page counts. The download holds the per-page table.
  await expect.poll(() => resultText(page), { timeout: 90000 }).toContain("pages3");
  const mixed = await downloadFormat(page, "txt");
  expect(mixed.bytes.toString("utf8"), "txt download holds the table").toContain("| Page |");
  expect(mixed.bytes.toString("utf8"), "page 3 is missing in the second file").toContain("missing");

  // Same two files again on a fresh page: every page must be identical.
  await gotoClean(page, "/tools/pdf-compare/", "pdf-compare");
  await page.locator(FILE_INPUT).setInputFiles([asFilePayload(a), asFilePayload(a)]);
  await run(page);
  await expect.poll(() => resultText(page), { timeout: 90000 }).toContain("pages2");
  const same = await downloadFormat(page, "txt");
  expect(same.bytes.toString("utf8"), "no page is missing").not.toContain("missing");
  const json = await downloadFormat(page, "json");
  expect(JSON.parse(json.bytes.toString("utf8")).pages.length, "json lists both pages").toBe(2);
  expectClean(watch, "pdf-compare");
});
