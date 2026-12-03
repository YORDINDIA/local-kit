// Local persistence. IndexedDB `everything-local` v3 with an in-memory fallback.
// Raw file bytes are stored only when preferences.keepFileCopies is true.

import { DEFAULT_PREFERENCES, type Preferences, type RecentFileRecord } from "./types";

export const DB_NAME = "everything-local";
export const DB_VERSION = 3;
export const STORE_NAMES = [
  "kv", "favorites", "recents", "projects", "files", "pdfSessions", "pdfBlobs",
] as const;
export type StoreName = (typeof STORE_NAMES)[number];

const KV_PREFERENCES = "preferences";
const FAVORITES_KEY = "list";
const RECENT_TOOLS_KEY = "tools";
const RECENT_FILES_KEY = "files";

export const RECENT_FILE_PER_CALL_LIMIT = 12;
export const RECENT_FILE_TOTAL_LIMIT = 24;
export const THUMB_MAX_SIDE = 240;
export const THUMB_QUALITY = 0.72;
export const THUMB_MAX_BYTES = 60 * 1024 * 1024;

export interface ProjectRecord {
  id: string;
  name: string;
  toolId: string;
  data?: unknown;
  updatedAt: number;
}

export interface PdfSessionRecord {
  id: string;
  name: string;
  pageCount?: number;
  data?: unknown;
  updatedAt: number;
}

export interface AddRecentFileOptions {
  /** Override the stored thumbnail. Use `null` to skip thumbnail generation. */
  thumb?: string | null;
  /** Override preferences.keepFileCopies for this call. */
  keepCopy?: boolean;
}

export interface StorageEstimate {
  usage: number;
  quota: number;
  records: number;
}

interface StoredRecord {
  key: string;
  value: unknown;
}

// Memory mirror. Used exclusively when IndexedDB is unavailable and as a
// read fallback when an IndexedDB operation fails.
const memory = new Map<StoreName, Map<string, unknown>>();

function memStore(store: StoreName): Map<string, unknown> {
  let map = memory.get(store);
  if (!map) {
    map = new Map<string, unknown>();
    memory.set(store, map);
  }
  return map;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      let request: IDBOpenDBRequest;
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION);
      } catch {
        resolve(null);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const store of STORE_NAMES) {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store, { keyPath: "key" });
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    }).catch(() => null);
  }
  return dbPromise;
}

async function readRequest<T>(
  store: StoreName,
  make: (objectStore: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(store, "readonly");
      const request = make(tx.objectStore(store));
      let value: T | null = null;
      request.onsuccess = () => { value = request.result; };
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeTx(store: StoreName, make: (objectStore: IDBObjectStore) => void): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(store, "readwrite");
      make(tx.objectStore(store));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/** Read one value from a store, returning `fallback` when absent or unavailable. */
export async function readLocal<T>(store: StoreName, key: string, fallback: T): Promise<T> {
  const mirror = memStore(store);
  const record = await readRequest<StoredRecord | undefined>(store, (os) => os.get(key));
  if (record && record.value !== undefined) {
    mirror.set(key, record.value);
    return record.value as T;
  }
  if (mirror.has(key)) return mirror.get(key) as T;
  return fallback;
}

/** Write one value to a store. Also mirrors the value in memory. */
export async function writeLocal(store: StoreName, key: string, value: unknown): Promise<void> {
  memStore(store).set(key, value);
  await writeTx(store, (os) => { os.put({ key, value } satisfies StoredRecord); });
}

/** Delete one key from a store and its memory mirror. */
export async function deleteLocal(store: StoreName, key: string): Promise<void> {
  memStore(store).delete(key);
  await writeTx(store, (os) => { os.delete(key); });
}

/** Return every stored value in a store, preferring IndexedDB. */
export async function readAllLocal<T>(store: StoreName): Promise<T[]> {
  const records = await readRequest<StoredRecord[]>(store, (os) => os.getAll());
  if (records && records.length) {
    const mirror = memStore(store);
    mirror.clear();
    for (const record of records) mirror.set(record.key, record.value);
    return records.map((record) => record.value as T);
  }
  return [...memStore(store).values()] as T[];
}

/** Remove all keys in a store. */
export async function clearStore(store: StoreName): Promise<void> {
  memStore(store).clear();
  await writeTx(store, (os) => { os.clear(); });
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/* -------------------------------------------------------------------------- */
/* Preferences                                                                 */
/* -------------------------------------------------------------------------- */

export async function getPreferences(): Promise<Preferences> {
  const stored = await readLocal<Partial<Preferences>>("kv", KV_PREFERENCES, {});
  const theme = stored.theme;
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    theme: theme === "light" || theme === "dark" || theme === "system" ? theme : DEFAULT_PREFERENCES.theme,
    exportFormats: { ...DEFAULT_PREFERENCES.exportFormats, ...(stored.exportFormats ?? {}) },
    locale: typeof stored.locale === "string" && stored.locale ? stored.locale : DEFAULT_PREFERENCES.locale,
  };
}

export async function setPreferences(patch: Partial<Preferences>): Promise<Preferences> {
  const next = { ...(await getPreferences()), ...patch };
  await writeLocal("kv", KV_PREFERENCES, next);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Favorites and recent tools                                                  */
/* -------------------------------------------------------------------------- */

export async function getFavorites(): Promise<string[]> {
  return asStringList(await readLocal<unknown>("favorites", FAVORITES_KEY, []));
}

export async function addFavorite(toolId: string): Promise<string[]> {
  if (!toolId) return getFavorites();
  const list = await getFavorites();
  if (!list.includes(toolId)) list.unshift(toolId);
  await writeLocal("favorites", FAVORITES_KEY, list);
  return list;
}

export async function removeFavorite(toolId: string): Promise<string[]> {
  const list = (await getFavorites()).filter((id) => id !== toolId);
  await writeLocal("favorites", FAVORITES_KEY, list);
  return list;
}

export async function getRecentTools(): Promise<string[]> {
  return asStringList(await readLocal<unknown>("recents", RECENT_TOOLS_KEY, []));
}

export async function pushRecentTool(toolId: string): Promise<string[]> {
  if (!toolId) return getRecentTools();
  const list = [toolId, ...(await getRecentTools()).filter((id) => id !== toolId)].slice(0, RECENT_FILE_PER_CALL_LIMIT);
  await writeLocal("recents", RECENT_TOOLS_KEY, list);
  return list;
}

export async function clearRecentTools(): Promise<void> {
  await writeLocal("recents", RECENT_TOOLS_KEY, []);
}

/* -------------------------------------------------------------------------- */
/* Recent files                                                                */
/* -------------------------------------------------------------------------- */

function fileKind(file: File): string {
  const type = file.type || "";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
  if (/\.(csv|tsv|json|xml|ya?ml|txt|md|log|svg)$/i.test(file.name)) return "text";
  if (/\.(zip|gz|tar|7z)$/i.test(file.name)) return "archive";
  return "file";
}

function fileFormat(file: File): string {
  const ext = /\.([a-z0-9]{1,8})$/i.exec(file.name)?.[1];
  if (ext) return ext.toLowerCase();
  const subtype = (file.type || "").split("/")[1] || "bin";
  return subtype.split(";")[0].toLowerCase();
}

function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader === "undefined") return Promise.reject(new Error("FileReader unavailable"));
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Thumbnail read failed"));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") {
      reject(new Error("Image decoding unavailable"));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image decode failed")); };
    image.src = url;
  });
}

/** Generate a small JPEG data URL. Large files and non-images are skipped. */
export async function makeThumbnail(file: File): Promise<string | undefined> {
  if (!file || file.size > THUMB_MAX_BYTES) return undefined;
  const type = file.type || "";
  if (!type.startsWith("image/") || /svg/i.test(type)) return undefined;
  try {
    const source: ImageBitmap | HTMLImageElement =
      typeof createImageBitmap === "function"
        ? await createImageBitmap(file)
        : await loadImageElement(file);
    const width = "width" in source ? source.width : 0;
    const height = "height" in source ? source.height : 0;
    const naturalWidth = "naturalWidth" in source ? source.naturalWidth : 0;
    const naturalHeight = "naturalHeight" in source ? source.naturalHeight : 0;
    const w = width || naturalWidth;
    const h = height || naturalHeight;
    if (!w || !h) return undefined;
    const scale = Math.min(1, THUMB_MAX_SIDE / Math.max(w, h));
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));
    let canvas: OffscreenCanvas | HTMLCanvasElement;
    if (typeof OffscreenCanvas !== "undefined") {
      canvas = new OffscreenCanvas(tw, th);
    } else if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = tw;
      canvas.height = th;
    } else {
      return undefined;
    }
    const ctx = canvas.getContext("2d") as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D
      | null;
    if (!ctx) return undefined;
    ctx.drawImage(source as CanvasImageSource, 0, 0, tw, th);
    if ("convertToBlob" in canvas) {
      const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: THUMB_QUALITY });
      return blobToDataUrl(blob);
    }
    return (canvas as HTMLCanvasElement).toDataURL("image/jpeg", THUMB_QUALITY);
  } catch {
    return undefined;
  }
}

export async function getRecentFiles(): Promise<RecentFileRecord[]> {
  const ids = asStringList(await readLocal<unknown>("recents", RECENT_FILES_KEY, []));
  if (ids.length) {
    const records = await Promise.all(
      ids.map((id) => readLocal<RecentFileRecord | null>("files", id, null)),
    );
    return records.filter((record): record is RecentFileRecord => Boolean(record));
  }
  return (await readAllLocal<RecentFileRecord>("files"))
    .sort((a, b) => b.openedAt - a.openedAt)
    .slice(0, RECENT_FILE_TOTAL_LIMIT);
}

export async function addRecentFile(
  file: File,
  toolId: string,
  opts?: AddRecentFileOptions,
): Promise<RecentFileRecord>;
export async function addRecentFile(
  files: File[],
  toolId: string,
  opts?: AddRecentFileOptions,
): Promise<RecentFileRecord[]>;
export async function addRecentFile(
  input: File | File[],
  toolId: string,
  opts: AddRecentFileOptions = {},
): Promise<RecentFileRecord | RecentFileRecord[]> {
  const files = (Array.isArray(input) ? input : [input]).slice(0, RECENT_FILE_PER_CALL_LIMIT);
  const preferences = await getPreferences();
  const keepCopy = opts.keepCopy ?? preferences.keepFileCopies;
  const records: RecentFileRecord[] = [];

  for (const file of files) {
    if (!file) continue;
    const thumb = opts.thumb === null
      ? undefined
      : opts.thumb ?? (preferences.rememberFiles ? await makeThumbnail(file) : undefined);
    const record: RecentFileRecord = {
      id: createRecordId(),
      name: file.name || "untitled",
      size: file.size,
      type: file.type || "application/octet-stream",
      kind: fileKind(file),
      format: fileFormat(file),
      toolId,
      openedAt: Date.now(),
      ...(thumb ? { thumb } : {}),
      ...(keepCopy ? { blob: file } : {}),
    };
    records.push(record);
    if (preferences.rememberFiles) await writeLocal("files", record.id, record);
  }

  if (preferences.rememberFiles && records.length) {
    const existing = await getRecentFiles();
    const seen = new Set(records.map((record) => record.id));
    const merged = [...records, ...existing.filter((record) => !seen.has(record.id))]
      .sort((a, b) => b.openedAt - a.openedAt)
      .slice(0, RECENT_FILE_TOTAL_LIMIT);
    const keep = new Set(merged.map((record) => record.id));
    for (const record of existing) {
      if (!keep.has(record.id)) await deleteLocal("files", record.id);
    }
    await writeLocal("recents", RECENT_FILES_KEY, merged.map((record) => record.id));
  }

  return Array.isArray(input) ? records : records[0];
}

export async function removeRecentFile(id: string): Promise<void> {
  const ids = (await getRecentFiles()).filter((record) => record.id !== id).map((record) => record.id);
  await deleteLocal("files", id);
  await writeLocal("recents", RECENT_FILES_KEY, ids);
}

export async function clearRecentFiles(): Promise<void> {
  const existing = await getRecentFiles();
  for (const record of existing) await deleteLocal("files", record.id);
  await writeLocal("recents", RECENT_FILES_KEY, []);
}

/** Remove stored file blobs while keeping names, sizes and thumbnails. */
export async function dropFileCopies(): Promise<number> {
  let dropped = 0;
  const records = await readAllLocal<RecentFileRecord>("files");
  for (const record of records) {
    if (record.blob) {
      dropped += 1;
      await writeLocal("files", record.id, { ...record, blob: undefined });
    }
  }
  // pdfBlobs belongs to PDF sessions and is intentionally left untouched.
  return dropped;
}

function createRecordId(): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `file-${random}`;
}

/* -------------------------------------------------------------------------- */
/* Projects and PDF sessions                                                   */
/* -------------------------------------------------------------------------- */

export async function getProjects(): Promise<ProjectRecord[]> {
  return (await readLocal<ProjectRecord[]>("projects", FAVORITES_KEY, []))
    .filter((project) => Boolean(project && project.id))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveProject(project?: ProjectRecord | ProjectRecord[]): Promise<void> {
  if (!project) return;
  const incoming = Array.isArray(project) ? project : [project];
  if (!incoming.length) return;
  const projects = await getProjects();
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const index = projects.findIndex((existing) => existing.id === item.id);
    if (index >= 0) projects[index] = item;
    else projects.push(item);
  }
  await writeLocal("projects", FAVORITES_KEY, projects.slice(0, 60));
}

export async function removeProject(id: string): Promise<void> {
  const projects = (await getProjects()).filter((project) => project.id !== id);
  await writeLocal("projects", FAVORITES_KEY, projects);
}

export async function savePdfSession(session: PdfSessionRecord): Promise<void> {
  if (!session || !session.id) return;
  await writeLocal("pdfSessions", session.id, session);
}

export async function getPdfSession(id: string): Promise<PdfSessionRecord | undefined> {
  return (await readLocal<PdfSessionRecord | null>("pdfSessions", id, null)) ?? undefined;
}

export async function getPdfSessions(): Promise<PdfSessionRecord[]> {
  return (await readAllLocal<PdfSessionRecord>("pdfSessions"))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/* -------------------------------------------------------------------------- */
/* Estimates and erasure                                                       */
/* -------------------------------------------------------------------------- */

export async function estimateStorage(): Promise<StorageEstimate> {
  let usage = 0;
  let quota = 0;
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      usage = estimate.usage ?? 0;
      quota = estimate.quota ?? 0;
    }
  } catch {
    // Optional API. Fall through to a local approximation.
  }
  let records = 0;
  let approximated = 0;
  for (const store of STORE_NAMES) {
    const values = await readAllLocal<unknown>(store);
    records += values.length;
    for (const value of values) {
      try {
        approximated += JSON.stringify(value)?.length ?? 0;
      } catch {
        approximated += 128;
      }
    }
  }
  return { usage: usage || approximated, quota, records };
}

export async function eraseAllLocalData(): Promise<void> {
  memory.clear();
  for (const store of STORE_NAMES) await clearStore(store);
}
