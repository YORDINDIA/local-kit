import { expect, test } from "@playwright/test";
import { expectClean, gotoClean } from "./utils";

// A value that cannot occur by chance. The test looks for it in every store and log.
const PASSWORD = "Qx7-wifi-canary-9341";
const SSID = "Studio-WiFi-E2E";

test("a Wi-Fi password is never stored, logged, or kept in history", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));
  page.on("pageerror", (error) => logs.push(error.message));

  const watch = await gotoClean(page, "/tools/wifi-qr/", "wifi-qr");

  await page.getByLabel("Network name (SSID)", { exact: true }).fill(SSID);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await expect(page.locator(".qr-generator .feature-surface__stage svg")).toBeVisible({ timeout: 10000 });
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.locator(".qr-generator pre.preview")).toContainText("WIFI:", { timeout: 10000 });

  // Let any debounced save or history write finish before reading the stores.
  await page.waitForTimeout(1000);

  const stores = await page.evaluate(async () => {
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

  expect(stores, "storage must not hold the password").not.toContain(PASSWORD);
  expect(logs.join("\n"), "console must not log the password").not.toContain(PASSWORD);
  expect(page.url(), "URL must not carry the password").not.toContain(PASSWORD);
  expectClean(watch, "wifi-qr");
});
