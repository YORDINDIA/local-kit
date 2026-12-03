const DB_NAME = "local-toolbox";
const DB_VERSION = 1;

type StoreName = "settings" | "favorites" | "recents";

interface StoredRecord {
  key: string;
  value: unknown;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of ["settings", "favorites", "recents"] as StoreName[]) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

export async function readLocal<T>(store: StoreName, key: string, fallback: T): Promise<T> {
  if (!("indexedDB" in window)) return fallback;
  try {
    const db = await openDb();
    try {
      return await new Promise<T>((resolve, reject) => {
        const request = db.transaction(store, "readonly").objectStore(store).get(key);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve((request.result as StoredRecord | undefined)?.value as T ?? fallback);
      });
    } finally {
      db.close();
    }
  } catch {
    return fallback;
  }
}

export async function writeLocal(store: StoreName, key: string, value: unknown): Promise<void> {
  if (!("indexedDB" in window)) return;
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(store, "readwrite");
        transaction.objectStore(store).put({ key, value } satisfies StoredRecord);
        transaction.onerror = () => reject(transaction.error);
        transaction.oncomplete = () => resolve();
      });
    } finally {
      db.close();
    }
  } catch {
    // Local preferences are optional. Tool output never depends on them.
  }
}
