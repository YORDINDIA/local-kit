import { expect, test, type Page } from "@playwright/test";

const DB_NAME = "everything-local";
const DB_VERSION = 3;
const STORES = ["kv", "favorites", "recents", "projects", "files", "pdfSessions", "pdfBlobs"];
const MIGRATION_KEY = "migration:file-bodies-v1";
const SEED_ID = "file-seed-p5a";
const SEED_NAME = "seeded-notes.txt";
const SEED_BODY = "P5A-SEED-BODY-7f3a";

/**
 * Write a legacy file record with a body, as the previous version did. Runs on a static
 * same-origin asset. Any path that the SPA fallback serves would boot the app here and run
 * the migration before the seed exists.
 */
async function seedLegacyFile(page: Page) {
  await page.goto("/art/favicon.svg", { waitUntil: "load" });
  await page.evaluate(async ({ dbName, version, stores, id, name, body }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName, version);
      request.onupgradeneeded = () => {
        for (const store of stores) {
          if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const put = (store: string, key: string, value: unknown) => new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    await put("files", id, {
      id, name, size: body.length, type: "text/plain", kind: "text", format: "txt",
      toolId: "word-counter", openedAt: 1700000000000,
      blob: new Blob([body], { type: "text/plain" }),
    });
    await put("recents", "files", [id]);
    await put("kv", "preferences", { theme: "light", sidebarCollapsed: false, rememberFiles: true, keepFileCopies: true, exportFormats: {}, locale: "en" });
    db.close();
  }, { dbName: DB_NAME, version: DB_VERSION, stores: STORES, id: SEED_ID, name: SEED_NAME, body: SEED_BODY });
}

/** Read IndexedDB state from the current origin. Blobs are reported as flags, never returned. */
async function readState(page: Page) {
  return page.evaluate(async ({ dbName }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    type Row = { key: string; value: unknown };
    const all = (store: string) => new Promise<Row[]>((resolve, reject) => {
      const tx = db.transaction(store, "readonly");
      const request = tx.objectStore(store).getAll();
      request.onsuccess = () => resolve(request.result as Row[]);
      request.onerror = () => reject(request.error);
    });
    const hasBody = (value: unknown): boolean => {
      if (value instanceof Blob || value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return true;
      if (value && typeof value === "object") return Object.values(value).some(hasBody);
      return false;
    };
    const stores = [...db.objectStoreNames];
    let bodyFound = false;
    const contents: Record<string, Row[]> = {};
    for (const store of stores) {
      contents[store] = await all(store);
      if (contents[store].some((row) => hasBody(row.value))) bodyFound = true;
    }
    db.close();
    const find = (store: string, key: string) => contents[store]?.find((row) => row.key === key)?.value;
    const bodyRows = stores.flatMap((store) => contents[store].filter((row) => hasBody(row.value)).map((row) => store + ":" + row.key));
    const files = (contents.files ?? []).map((row) => {
      const record = row.value as Record<string, unknown>;
      return { id: row.key, name: record.name, toolId: record.toolId, openedAt: record.openedAt, hasBlobProperty: "blob" in record, hasBlob: hasBody(record) };
    });
    const marker = JSON.stringify(contents);
    return {
      stores,
      bodyFound,
      bodyRows,
      files,
      migrated: find("kv", "migration:file-bodies-v1") === true,
      recentIds: find("recents", "files") ?? null,
      preferences: (find("kv", "preferences") as Record<string, unknown> | undefined) ?? null,
      serialized: marker,
    };
  }, { dbName: DB_NAME });
}

test("migration removes the stored body, keeps the record, runs once, and raises no error", async ({ page }) => {
  // Seed first. The static seed page is not part of the three app loads below.
  await seedLegacyFile(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push("console: " + message.text()); });
  page.on("response", (response) => { if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`); });

  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect.poll(async () => (await readState(page)).migrated, { timeout: 15000 }).toBe(true);

  const first = await readState(page);
  expect(first.bodyRows, "no Blob or ArrayBuffer may remain in any store").toEqual([]);
  expect(first.files).toEqual([{ id: SEED_ID, name: SEED_NAME, toolId: "word-counter", openedAt: 1700000000000, hasBlobProperty: false, hasBlob: false }]);
  expect(first.recentIds).toEqual([SEED_ID]);
  expect(first.preferences, "legacy keepFileCopies key must be removed").not.toHaveProperty("keepFileCopies");
  expect(first.preferences).toMatchObject({ theme: "light" });
  expect(first.serialized).not.toContain(SEED_BODY);

  await page.goto("/recent/", { waitUntil: "load" });
  await expect(page.getByText(SEED_NAME).first()).toBeVisible();

  // Second load: no error, record unchanged.
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  const second = await readState(page);
  expect(second.files).toEqual(first.files);
  expect(second.bodyFound).toBe(false);

  // Run-once guard: a body written after the migration survives later loads.
  await page.evaluate(async ({ dbName }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put({ key: "file-late-1", value: { id: "file-late-1", name: "late.txt", size: 4, type: "text/plain", kind: "text", format: "txt", toolId: "home", openedAt: 1, blob: new Blob(["late"]) } });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, { dbName: DB_NAME });
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  const third = await readState(page);
  expect(third.files.find((file) => file.id === "file-late-1")?.hasBlob, "migration must not run twice").toBe(true);

  expect(errors, "no page or console errors across three loads").toEqual([]);
});

test("Home alone runs the migration on boot", async ({ page }) => {
  await seedLegacyFile(page);
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  await expect.poll(async () => (await readState(page)).migrated, { timeout: 15000 }).toBe(true);
  const state = await readState(page);
  expect(state.bodyRows, "Home boot must remove the stored body").toEqual([]);
  expect(state.serialized).not.toContain(SEED_BODY);
});

test("a tool run and a dropped file write no file body", async ({ page }) => {
  await page.goto("/tools/word-counter/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  const marker = "P5A-RUN-MARKER-" + Date.now();
  await page.locator('[data-qa="tool-input"]').first().fill(marker + " alpha beta");
  await page.locator('[data-qa="tool-run"]').first().click();
  await page.waitForFunction(() => {
    const pane = document.querySelector('[data-qa="tool-output"]');
    return Boolean(pane && (pane.querySelector('[data-qa="tool-output-actions"]') || pane.querySelector('[data-qa="tool-error"]')));
  }, null, { timeout: 20000 });

  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator("h1").first()).toBeVisible();
  const fileInput = page.locator('input[type="file"]').first();
  expect(await fileInput.count(), "home must expose a file input").toBeGreaterThan(0);
  await fileInput.setInputFiles({ name: "upload-p5a.txt", mimeType: "text/plain", buffer: Buffer.from(marker) });
  await expect(page.getByText("upload-p5a.txt").first()).toBeVisible({ timeout: 10000 });

  const state = await readState(page);
  expect(state.bodyFound, "no Blob or ArrayBuffer in any IndexedDB store").toBe(false);
  expect(state.files.every((file) => !file.hasBlobProperty), "no file record carries a blob").toBe(true);
  expect(state.serialized).not.toContain(marker);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(storage).not.toContain(marker);
});
