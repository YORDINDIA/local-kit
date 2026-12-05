// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

const STORES = ["kv", "favorites", "recents", "projects", "files", "pdfSessions", "pdfBlobs"];
const FLAG = "migration:file-bodies-v1";
type FakeData = Map<string, Map<string, unknown>>;
type FailRule = (store: string, op: string) => boolean;

// Minimal IndexedDB double. Each transaction applies on a copy and commits only when every request succeeds.
function createFakeIndexedDB(data: FakeData, fail: FailRule = () => false) {
  for (const store of STORES) if (!data.has(store)) data.set(store, new Map());

  const makeTransaction = (storeName: string, mode: "readonly" | "readwrite") => {
    const staged = new Map(data.get(storeName));
    const queued: Array<() => void> = [];
    let failed = false;
    const enqueue = (op: string, run: () => unknown) => {
      const request: { result?: unknown; error?: unknown; onsuccess?: () => void; onerror?: () => void } = {};
      queued.push(() => {
        if (failed) return;
        if (fail(storeName, op)) {
          failed = true;
          request.error = new Error(`injected ${op} failure on ${storeName}`);
          request.onerror?.();
          return;
        }
        request.result = run();
        request.onsuccess?.();
      });
      return request;
    };
    const objectStore = {
      get: (key: string) => enqueue("get", () => (staged.has(key) ? { key, value: staged.get(key) } : undefined)),
      getAll: () => enqueue("getAll", () => [...staged].map(([key, value]) => ({ key, value }))),
      put: (record: { key: string; value: unknown }) => enqueue("put", () => { staged.set(record.key, record.value); }),
      delete: (key: string) => enqueue("delete", () => { staged.delete(key); }),
      clear: () => enqueue("clear", () => { staged.clear(); }),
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

  return {
    open: () => {
      const request: {
        result?: unknown;
        onupgradeneeded?: () => void;
        onsuccess?: () => void;
        onerror?: () => void;
        onblocked?: () => void;
      } = {};
      request.result = {
        objectStoreNames: { contains: (store: string) => data.has(store) },
        createObjectStore: (store: string) => { if (!data.has(store)) data.set(store, new Map()); },
        transaction: (storeName: string, mode: "readonly" | "readwrite") => makeTransaction(storeName, mode),
        close: () => undefined,
      };
      setTimeout(() => {
        request.onupgradeneeded?.();
        request.onsuccess?.();
      }, 0);
      return request;
    },
  };
}

// Each load gets a fresh module, so the once-per-load migration guard starts clean.
async function freshStorage() {
  vi.resetModules();
  vi.stubGlobal("indexedDB", undefined);
  return import("../../src/core/storage");
}

async function loadWithDb(data: FakeData, fail?: FailRule) {
  vi.resetModules();
  vi.stubGlobal("indexedDB", createFakeIndexedDB(data, fail));
  return import("../../src/core/storage");
}

const RECORD = {
  id: "file-unit-1",
  name: "notes.txt",
  size: 5,
  type: "text/plain",
  kind: "text",
  format: "txt",
  toolId: "word-counter",
  openedAt: 1700000000000,
};

function seededData(): FakeData {
  const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
  data.get("files")!.set(RECORD.id, { ...RECORD, blob: new Blob(["hello"], { type: "text/plain" }) });
  data.get("recents")!.set("files", [RECORD.id]);
  data.get("pdfBlobs")!.set("pdf-1", new Blob(["%PDF"]));
  data.get("kv")!.set("preferences", { theme: "dark", keepFileCopies: true, exportFormats: {}, locale: "en" });
  return data;
}

describe("file body migration", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it("deletes stored bodies and keeps the history metadata", async () => {
    const storage = await freshStorage();
    await storage.writeLocal("files", RECORD.id, { ...RECORD, blob: new Blob(["hello"], { type: "text/plain" }) });
    await storage.writeLocal("recents", "files", [RECORD.id]);

    const records = await storage.getRecentFiles();
    expect(records).toHaveLength(1);
    expect(records[0]).not.toHaveProperty("blob");
    expect(records[0]).toMatchObject({ id: RECORD.id, name: "notes.txt", toolId: "word-counter", openedAt: RECORD.openedAt });
  });

  it("clears the pdfBlobs store and the legacy keepFileCopies preference", async () => {
    const storage = await freshStorage();
    await storage.writeLocal("pdfBlobs", "pdf-1", new Blob(["%PDF"]));
    await storage.writeLocal("kv", "preferences", { theme: "dark", keepFileCopies: true, exportFormats: {}, locale: "en" });

    await storage.migrateFileBodies();

    expect(await storage.readLocal("pdfBlobs", "pdf-1", null)).toBeNull();
    const prefs = await storage.getPreferences();
    expect(prefs.theme).toBe("dark");
    expect(prefs).not.toHaveProperty("keepFileCopies");
  });

  it("runs once per load: a body written after the migration is not removed by it", async () => {
    const storage = await freshStorage();
    await storage.migrateFileBodies();
    await storage.writeLocal("files", RECORD.id, { ...RECORD, blob: new Blob(["late"]) });
    await storage.migrateFileBodies();
    const [record] = await storage.getRecentFiles();
    expect(record).toHaveProperty("blob");
  });

  it("addRecentFile keeps metadata only, even when a legacy preference is set", async () => {
    const storage = await freshStorage();
    await storage.setPreferences({ keepFileCopies: true } as never);
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    const record = await storage.addRecentFile(file, "word-counter");
    expect(record.blob).toBeUndefined();
    expect(record).not.toHaveProperty("blob");
    const stored = await storage.getRecentFiles();
    expect(stored[0].name).toBe("notes.txt");
    expect(stored[0]).not.toHaveProperty("blob");
  });
});

describe("file body migration: failed writes keep the flag unset", () => {
  it("a failed read leaves the flag unset; the next load removes the body", async () => {
    const data = seededData();
    const first = await loadWithDb(data, (store, op) => store === "files" && op === "getAll");
    await first.migrateFileBodies();
    expect(data.get("kv")!.has(FLAG)).toBe(false);

    const second = await loadWithDb(data);
    await second.migrateFileBodies();
    expect(data.get("files")!.get(RECORD.id)).not.toHaveProperty("blob");
    expect(data.get("kv")!.get(FLAG)).toBe(true);
  });

  beforeEach(() => { vi.unstubAllGlobals(); });

  it("a failed pdfBlobs clear leaves the flag unset; the next load completes the migration", async () => {
    const data = seededData();
    const first = await loadWithDb(data, (store, op) => store === "pdfBlobs" && op === "clear");
    await first.migrateFileBodies();
    expect(data.get("kv")!.has(FLAG)).toBe(false);
    expect(data.get("pdfBlobs")!.size).toBe(1);

    const second = await loadWithDb(data);
    await second.migrateFileBodies();
    expect(data.get("kv")!.get(FLAG)).toBe(true);
    expect(data.get("pdfBlobs")!.size).toBe(0);
    expect(data.get("files")!.get(RECORD.id)).not.toHaveProperty("blob");
  });

  it("a failed body write leaves the flag unset; the next load removes the body", async () => {
    const data = seededData();
    const first = await loadWithDb(data, (store, op) => store === "files" && op === "put");
    await first.migrateFileBodies();
    expect(data.get("kv")!.has(FLAG)).toBe(false);
    expect(data.get("files")!.get(RECORD.id)).toHaveProperty("blob");

    const second = await loadWithDb(data);
    await second.migrateFileBodies();
    expect(data.get("files")!.get(RECORD.id)).not.toHaveProperty("blob");
    expect(data.get("kv")!.get(FLAG)).toBe(true);
  });
});

describe("recent files: a failed delete keeps the list and the store in step", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it("clearRecentFiles stops at the first failed delete and lists only the rows that remain", async () => {
    const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
    const ids = ["rec-a", "rec-b", "rec-c"];
    for (const id of ids) data.get("files")!.set(id, { ...RECORD, id, name: `${id}.txt` });
    data.get("recents")!.set("files", ids);
    let fileDeletes = 0;
    const storage = await loadWithDb(data, (store, op) => store === "files" && op === "delete" && ++fileDeletes === 2);

    expect(await storage.clearRecentFiles()).toBe(false);

    const listed = (await storage.getRecentFiles()).map((record) => record.id);
    expect(listed).toEqual(["rec-b", "rec-c"]);
    expect([...data.get("files")!.keys()].sort()).toEqual(["rec-b", "rec-c"]);
  });

  it("an empty recents list lists no rows, and clearRecentFiles removes the orphan row", async () => {
    const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
    data.get("files")!.set("orphan", { ...RECORD, id: "orphan" });
    data.get("recents")!.set("files", []);
    const storage = await loadWithDb(data);
    expect(await storage.getRecentFiles()).toEqual([]);
    expect(await storage.clearRecentFiles()).toBe(true);
    expect(data.get("files")!.size).toBe(0);
  });
});

describe("erase and clear report success only when every delete or clear succeeds", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  function seedRows(): FakeData {
    const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
    data.get("files")!.set("rec-a", { ...RECORD, id: "rec-a" });
    data.get("files")!.set("orphan", { ...RECORD, id: "orphan" });
    data.get("recents")!.set("files", ["rec-a"]);
    data.get("pdfBlobs")!.set("pdf-1", new Blob(["%PDF"]));
    return data;
  }

  it("clearRecentFiles returns true and removes listed and orphan rows", async () => {
    const data = seedRows();
    const storage = await loadWithDb(data);
    expect(await storage.clearRecentFiles()).toBe(true);
    expect(data.get("files")!.size).toBe(0);
    expect(await storage.getRecentFiles()).toEqual([]);
  });

  it("clearRecentFiles returns false when a delete fails and keeps the rows that remain", async () => {
    const data = seedRows();
    const storage = await loadWithDb(data, (store, op) => store === "files" && op === "delete");
    expect(await storage.clearRecentFiles()).toBe(false);
    expect(data.get("files")!.size).toBe(2);
  });

  it("clearRecentTools returns true and removes the recent tools list", async () => {
    const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
    data.get("recents")!.set("tools", ["word-counter"]);
    const storage = await loadWithDb(data);
    expect(await storage.clearRecentTools()).toBe(true);
    expect(data.get("recents")!.has("tools")).toBe(false);
    expect(await storage.getRecentTools()).toEqual([]);
  });

  it("clearRecentTools returns false when the delete fails and keeps the list", async () => {
    const data: FakeData = new Map(STORES.map((store) => [store, new Map<string, unknown>()]));
    data.get("recents")!.set("tools", ["word-counter"]);
    const storage = await loadWithDb(data, (store, op) => store === "recents" && op === "delete");
    expect(await storage.clearRecentTools()).toBe(false);
    expect(await storage.getRecentTools()).toEqual(["word-counter"]);
  });

  it("eraseAllLocalData returns true and empties every store when every clear succeeds", async () => {
    const data = seedRows();
    const storage = await loadWithDb(data);
    expect(await storage.eraseAllLocalData()).toBe(true);
    expect(data.get("files")!.size).toBe(0);
    expect(data.get("pdfBlobs")!.size).toBe(0);
  });

  it("eraseAllLocalData returns false when the files clear fails and still clears the other stores", async () => {
    const data = seedRows();
    const storage = await loadWithDb(data, (store, op) => store === "files" && op === "clear");
    expect(await storage.eraseAllLocalData()).toBe(false);
    expect(data.get("files")!.size).toBe(2);
    expect(data.get("pdfBlobs")!.size).toBe(0);
  });
});
