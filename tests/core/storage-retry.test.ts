// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";

const STORES = ["kv", "favorites", "recents", "projects", "files", "pdfSessions", "pdfBlobs"];
type FakeData = Map<string, Map<string, unknown>>;
// One plan per open request, in call order. Requests past the list succeed.
// "blocked" never completes. "blocked-then-success" fires blocked, then a late success.
type OpenPlan = "success" | "error" | "blocked" | "blocked-then-success";

interface FakeStats {
  opens: number;
  openConnections: number;
}

// Minimal IndexedDB double. Each transaction applies on a copy and commits only when every request succeeds.
function createFakeIndexedDB(data: FakeData, plans: OpenPlan[] = []) {
  for (const store of STORES) if (!data.has(store)) data.set(store, new Map());
  const stats: FakeStats = { opens: 0, openConnections: 0 };

  const makeTransaction = (storeName: string, mode: "readonly" | "readwrite") => {
    const staged = new Map(data.get(storeName));
    const queued: Array<() => void> = [];
    let failed = false;
    const enqueue = (run: () => unknown) => {
      const request: { result?: unknown; error?: unknown; onsuccess?: () => void; onerror?: () => void } = {};
      queued.push(() => {
        if (failed) return;
        request.result = run();
        request.onsuccess?.();
      });
      return request;
    };
    const objectStore = {
      get: (key: string) => enqueue(() => (staged.has(key) ? { key, value: staged.get(key) } : undefined)),
      getAll: () => enqueue(() => [...staged].map(([key, value]) => ({ key, value }))),
      put: (record: { key: string; value: unknown }) => enqueue(() => { staged.set(record.key, record.value); }),
      delete: (key: string) => enqueue(() => { staged.delete(key); }),
      clear: () => enqueue(() => { staged.clear(); }),
    };
    const tx = {
      oncomplete: null as null | (() => void),
      onerror: null as null | (() => void),
      onabort: null as null | (() => void),
      objectStore: () => objectStore,
    };
    setTimeout(() => {
      for (const step of queued) step();
      if (failed) {
        tx.onerror?.();
        tx.onabort?.();
        return;
      }
      if (mode === "readwrite") data.set(storeName, staged);
      tx.oncomplete?.();
    }, 0);
    return tx;
  };

  const open = () => {
    stats.opens += 1;
    const plan = plans.shift() ?? "success";
    const request: {
      result?: unknown;
      onupgradeneeded?: () => void;
      onsuccess?: () => void;
      onerror?: () => void;
      onblocked?: () => void;
    } = {};
    if (plan === "error") {
      setTimeout(() => request.onerror?.(), 0);
      return request;
    }
    if (plan === "blocked") {
      setTimeout(() => request.onblocked?.(), 0);
      return request;
    }
    const connect = () => {
      let closed = false;
      stats.openConnections += 1;
      request.result = {
        objectStoreNames: { contains: (store: string) => data.has(store) },
        createObjectStore: (store: string) => { if (!data.has(store)) data.set(store, new Map()); },
        transaction: (storeName: string, mode: "readonly" | "readwrite") => makeTransaction(storeName, mode),
        close: () => {
          if (closed) return;
          closed = true;
          stats.openConnections -= 1;
        },
      };
      request.onupgradeneeded?.();
      request.onsuccess?.();
    };
    if (plan === "blocked-then-success") {
      setTimeout(() => request.onblocked?.(), 0);
      setTimeout(connect, 10);
    } else {
      setTimeout(connect, 0);
    }
    return request;
  };

  return { stats, api: { open } };
}

async function loadWithDb(plans: OpenPlan[] = []) {
  const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
  const fake = createFakeIndexedDB(data, plans);
  vi.resetModules();
  vi.stubGlobal("indexedDB", fake.api);
  const storage = await import("../../src/core/storage");
  return { storage, data, stats: fake.stats };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("open retry: a failed or blocked open does not stick", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("(a) a failed first open returns false, and the next clear opens again and succeeds", async () => {
    const { storage, stats } = await loadWithDb(["error"]);
    expect(await storage.clearRecentTools()).toBe(false);
    expect(await storage.clearRecentTools()).toBe(true);
    expect(stats.opens).toBe(2);
  });

  it("(b) a blocked first open returns false, and the next call opens again and succeeds", async () => {
    const { storage, stats } = await loadWithDb(["blocked"]);
    expect(await storage.clearRecentTools()).toBe(false);
    expect(await storage.clearRecentTools()).toBe(true);
    expect(stats.opens).toBe(2);
  });

  it("(c) a late success after a blocked result closes that connection at once", async () => {
    const { storage, stats } = await loadWithDb(["blocked-then-success"]);
    expect(await storage.clearRecentTools()).toBe(false);
    await wait(30);
    expect(stats.openConnections).toBe(0);
    expect(await storage.clearRecentTools()).toBe(true);
    expect(stats.openConnections).toBe(1);
    expect(stats.opens).toBe(2);
  });

  it("(d) concurrent calls share one open request", async () => {
    const { storage, stats } = await loadWithDb();
    const results = await Promise.all([
      storage.readLocal("kv", "a", "none"),
      storage.readLocal("kv", "b", "none"),
      storage.readLocal("files", "c", "none"),
    ]);
    expect(results).toEqual(["none", "none", "none"]);
    expect(stats.opens).toBe(1);
    expect(stats.openConnections).toBe(1);
  });

  it("(d) concurrent calls that share a blocked open all resolve false and then recover", async () => {
    const { storage, stats } = await loadWithDb(["blocked"]);
    const first = await Promise.all([storage.clearRecentTools(), storage.clearRecentFiles()]);
    expect(first).toEqual([false, false]);
    expect(stats.opens).toBe(1);
    expect(await storage.clearRecentTools()).toBe(true);
    expect(stats.opens).toBe(2);
  });

  it("(e) after a failed open, later writes and reads work and the connection is then reused", async () => {
    const { storage, stats } = await loadWithDb(["error"]);
    expect(await storage.writeLocal("kv", "k", "first")).toBe(false);
    expect(await storage.writeLocal("kv", "k", "second")).toBe(true);
    expect(await storage.readLocal("kv", "k", "none")).toBe("second");
    expect(await storage.writeLocal("kv", "k", "third")).toBe(true);
    expect(stats.opens).toBe(2);
    expect(stats.openConnections).toBe(1);
  });
});
