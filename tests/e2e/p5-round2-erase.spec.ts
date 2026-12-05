import { expect, test, type Page } from "@playwright/test";

// P5 round 2: erase and clear across tabs, failure alerts, and the migration on a non-Home route.

const DB_NAME = "everything-local";
const MIGRATION_KEY = "migration:file-bodies-v1";

/** Read the file rows and the recents list from IndexedDB. Blobs are never returned. */
async function readRows(page: Page) {
  return page.evaluate(async ({ dbName }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const getAll = (store: string) => new Promise<Array<{ key: string; value: unknown }>>((resolve, reject) => {
        const tx = db.transaction(store, "readonly");
        const request = tx.objectStore(store).getAll();
        request.onsuccess = () => resolve(request.result as Array<{ key: string; value: unknown }>);
        request.onerror = () => reject(request.error);
      });
      const files = await getAll("files");
      const recents = await getAll("recents");
      const list = recents.find((row) => row.key === "files");
      const listIds = Array.isArray(list?.value) ? ([...(list!.value as string[])].sort()) : null;
      return { fileKeys: files.map((row) => row.key).sort(), listIds };
    } finally {
      db.close();
    }
  }, { dbName: DB_NAME });
}

/** Read the migration flag from the kv store. */
async function readMigrationFlag(page: Page, key: string): Promise<boolean> {
  return page.evaluate(async ({ dbName, flagKey }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("kv")) return false;
      const record = await new Promise<{ value?: unknown } | undefined>((resolve, reject) => {
        const tx = db.transaction("kv", "readonly");
        const request = tx.objectStore("kv").get(flagKey);
        request.onsuccess = () => resolve(request.result as { value?: unknown } | undefined);
        request.onerror = () => reject(request.error);
      });
      return record?.value === true;
    } finally {
      db.close();
    }
  }, { dbName: DB_NAME, flagKey: key });
}

/** Add one file through the Home drop card. */
async function dropFile(page: Page, name: string) {
  await page.locator('[data-qa="universal-drop"] input[type="file"]').first().setInputFiles({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from("p5 round 2 metadata test " + name),
  });
  await expect(page.getByText(name).first()).toBeVisible({ timeout: 10000 });
}

test("D-INT-8: a page with no reload keeps the rows and the list in step with another tab's erase", async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const pageA = await context.newPage();
    await pageA.goto("/", { waitUntil: "load" });
    await expect(pageA.locator("h1").first()).toBeVisible();
    await dropFile(pageA, "before-erase.txt");
    await expect.poll(async () => (await readRows(pageA)).fileKeys.length, { timeout: 10000 }).toBe(1);

    const pageB = await context.newPage();
    await pageB.goto("/settings/", { waitUntil: "load" });
    await pageB.getByRole("button", { name: "Erase all local data" }).click();
    await pageB.getByRole("button", { name: "Erase everything" }).click();
    await expect(pageB.locator('[data-qa="settings-notice"]')).toContainText("All local data erased.");

    // Page A is not reloaded. It adds a file after the erase.
    await dropFile(pageA, "after-erase.txt");
    const rows = await readRows(pageA);
    expect(rows.fileKeys, "exactly one row after the erase and the new add").toHaveLength(1);
    expect(rows.listIds, "the list names only rows the store holds").toEqual(rows.fileKeys);
  } finally {
    await context.close();
  }
});

test("D-INT-17(a) / D-INT-6 UI: clear history and erase show a failure alert when IndexedDB open fails", async ({ page }) => {
  await page.addInitScript(() => {
    const broken = {
      open: () => {
        const request: { onerror?: () => void; onblocked?: () => void } = {};
        setTimeout(() => request.onerror?.(), 0);
        return request;
      },
    };
    Object.defineProperty(window, "indexedDB", { configurable: true, get: () => broken });
  });
  await page.goto("/settings/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();

  await page.locator('[data-qa="settings-clear"]').click();
  const notice = page.locator('[data-qa="settings-notice"]');
  await expect(notice).toHaveAttribute("role", "alert");
  await expect(notice).toContainText("Could not clear all local history. Some entries remain. Try again.");

  await page.getByRole("button", { name: "Erase all local data" }).click();
  await page.getByRole("button", { name: "Erase everything" }).click();
  await expect(notice).toHaveAttribute("role", "alert");
  await expect(notice).toContainText("Could not erase all local data. Some data may remain. Try again.");
});

test("D-INT-17(b): the migration flag is set after a load on a tool route", async ({ page }) => {
  await page.goto("/tools/word-counter/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect.poll(async () => readMigrationFlag(page, MIGRATION_KEY), { timeout: 15000 }).toBe(true);
});
