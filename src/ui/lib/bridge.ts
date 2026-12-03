// Bridges UI to the core modules. Core files are written in parallel, so every
// import is dynamic and has a local fallback. Once the modules exist, the real
// implementations take over without any UI changes.

import {
  CATEGORY_IDS,
  DEFAULT_PREFERENCES,
  type CategoryId,
  type CategoryMeta,
  type Preferences,
  type RecentFileRecord,
  type ToolSpec,
} from "../../core/types";
import sourceCatalog from "../../sourceCatalog.json";
import { registerSurface, type FeatureSurface } from "../../core/ui-contract";

/* ------------------------------ public types ------------------------------ */

export interface RegistryApi {
  CATEGORY_META: CategoryMeta[];
  TOOLS: ToolSpec[];
  TOOL_BY_ID: Map<string, ToolSpec> | Record<string, ToolSpec>;
  findTool: (id: string) => ToolSpec | undefined;
  toolsForCategory: (id: CategoryId) => ToolSpec[];
  FEATURED_IDS: string[];
  MOST_USED_IDS: string[];
  POPULAR_IDS: string[];
}

export interface SearchItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  href?: string;
  toolId?: string;
  categoryId?: string;
  kind: string;
  score: number;
}
export interface SearchGroup { id: string; label: string; items: SearchItem[] }
export interface SearchResult { groups: SearchGroup[]; items: SearchItem[]; total: number }
export interface SearchContext {
  tools: ToolSpec[];
  categories: CategoryMeta[];
  favorites?: string[];
  recentTools?: string[];
  recentFiles?: RecentFileRecord[];
  locale?: string;
  limit?: number;
}

export interface ShortcutHandlers {
  onSearch?: () => void;
  onOpen?: () => void;
  onPaste?: () => void;
  onShortcuts?: () => void;
  onHome?: () => void;
  onEscape?: () => void;
  onClose?: () => void;
  onFocusSearch?: () => void;
  onSlash?: () => void;
  onToggleTheme?: () => void;
  onRun?: () => void;
  onCancel?: () => void;
  onSave?: () => void;
  onExport?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

export interface StorageEstimate { usage: number; quota: number; records: number }
export interface ProjectRecord { id: string; name: string; toolId: string; data?: unknown; updatedAt: number }

/* --------------------------- fallback registry ---------------------------- */

const CURATED: Record<string, { name: string; description: string; quick?: boolean; popular?: boolean; featured?: boolean; preview?: ToolSpec["preview"]; exports?: ToolSpec["exports"]; input?: ToolSpec["input"] }> = {
  "photo-editor": { name: "Photo Editor", description: "Crop, adjust, filter, annotate and layer photos", featured: true, preview: "image", exports: ["png", "jpeg", "webp"] },
  "image-compress": { name: "Image Compressor", description: "Make images smaller with a live quality preview", quick: true, popular: true, preview: "image", exports: ["webp"] },
  "image-convert": { name: "Image Converter", description: "Convert between PNG, JPEG, WebP and AVIF", quick: true, preview: "image" },
  "image-resize": { name: "Image Resizer", description: "Resize by pixels or percentage with aspect lock", quick: true, popular: true, preview: "image" },
  "image-crop": { name: "Image Cropper", description: "Crop to any aspect ratio, then export", quick: true, preview: "image" },
  "pdf-merge": { name: "Merge PDF", description: "Combine multiple PDFs in any order", quick: true, popular: true, featured: true, preview: "pdf", exports: ["pdf"] },
  "pdf-compress": { name: "Compress PDF", description: "Reduce PDF file size locally", quick: true, preview: "pdf", exports: ["pdf"] },
  "pdf-split": { name: "Split PDF", description: "Split by ranges, every page or every N pages", quick: true, popular: true, preview: "pdf", exports: ["pdf"] },
  "csv-studio": { name: "CSV Studio", description: "Explore, profile, clean, chart and export tabular data", featured: true, preview: "table", exports: ["csv"] },
  "json-studio": { name: "JSON Studio", description: "Format, validate, explore and convert JSON", quick: true, popular: true, featured: true, preview: "code", exports: ["json"] },
  "regex-tester": { name: "Regex Tester", description: "Live matching, capture groups and replace", quick: true, popular: true, featured: true, preview: "text" },
  "diff-checker": { name: "Diff Checker", description: "Compare text, JSON or code side by side", quick: true, popular: true, preview: "diff" },
  "jwt-decoder": { name: "JWT Decoder", description: "Decode header and claims, verify HMAC signatures", quick: true, preview: "json" as ToolSpec["preview"] },
  "base64": { name: "Base64 Encoder", description: "Encode text or files as Base64 and data URLs", quick: true, popular: true, preview: "text" },
  "hash-generator": { name: "Hash Generator", description: "SHA-1, SHA-256, SHA-384, SHA-512 and HMAC", quick: true, preview: "text" },
  "uuid-generator": { name: "UUID Generator", description: "Generate UUID v4 and time-ordered v7 IDs", quick: true, preview: "text" },
  "word-counter": { name: "Word Counter", description: "Count words as you type or paste", quick: true, popular: true, preview: "text" },
  "text-cleaner": { name: "Text Cleaner", description: "Trim, dedupe, sort and clean up messy text", quick: true, preview: "text" },
  "markdown-editor": { name: "Markdown Editor", description: "Write Markdown with a live, sanitized preview", quick: true, popular: true, featured: true, preview: "html" },
  "find-replace": { name: "Find & Replace", description: "Replace text with plain or regex search", quick: true, preview: "text" },
  "color-tools": { name: "Color Picker", description: "Pick and convert HEX, RGB, HSL, HSV and OKLCH", quick: true, popular: true, preview: "color" },
  "contrast-checker": { name: "Contrast Checker", description: "WCAG 2 contrast ratio for text and UI", quick: true, preview: "color" },
  "qr-generator": { name: "QR Code Generator", description: "Links, text, Wi-Fi, contacts and more, PNG or SVG", quick: true, popular: true, preview: "image", exports: ["png", "svg"] },
  "unit-converter": { name: "Unit Converter", description: "Length, mass, temperature, data, speed and more", quick: true, popular: true, preview: "text" },
  "percentage-calculator": { name: "Percentage Calculator", description: "Percent of, what percent, change and difference", quick: true, preview: "text" },
  "zip-tool": { name: "ZIP Extractor", description: "Browse a ZIP and extract selected files", quick: true, preview: "mixed", exports: ["zip"] },
  "file-inspector": { name: "File Inspector", description: "Type, signature, metadata and hex for any file", quick: true, preview: "text" },
};

const CATEGORY_LABELS: Record<CategoryId, string> = {
  images: "Images", pdf: "PDF", data: "Data", developer: "Developer", text: "Text",
  design: "Design", career: "Career", files: "Files", utilities: "Utilities",
  business: "Business", social: "Social", security: "Security", media: "Media",
};
const CATEGORY_TINTS: Record<CategoryId, string> = {
  images: "#f6d9c8", pdf: "#f2d8cf", data: "#dfe9df", developer: "#dbe5ef",
  text: "#eee2ce", design: "#f7dfd1", career: "#eae5dc", files: "#dfe9e6",
  utilities: "#e5e8d8", business: "#f1e4cd", social: "#f7deda",
  security: "#dce6e8", media: "#efe0d9",
};
const CATEGORY_ACCENTS: Record<CategoryId, string> = {
  images: "#b4552f", pdf: "#a64632", data: "#39725a", developer: "#3c6595",
  text: "#8b6231", design: "#a6522e", career: "#6d665c", files: "#39756d",
  utilities: "#687239", business: "#8a6426", social: "#a34d45",
  security: "#3c6f79", media: "#8c5a48",
};
const CATEGORY_DESCRIPTIONS: Record<CategoryId, string> = {
  images: "Edit, convert and prepare pictures without an upload step.",
  pdf: "Merge, split, inspect and sign documents in this tab.",
  data: "Explore, clean and convert spreadsheets and structured data.",
  developer: "Inspect, encode, format and debug code and requests.",
  text: "Write, count, clean and transform plain text and Markdown.",
  design: "Build colors, type scales, CSS and original graphics.",
  career: "A short note about work and tools for a working day.",
  files: "Inspect, archive and organize local files and folders.",
  utilities: "Calculators, converters, dates and everyday helpers.",
  business: "Invoices, margins, rates and small-business math.",
  social: "Size and style images for every social platform.",
  security: "Hashes, keys, secrets and private checks on device.",
  media: "Audio, video, timers and generated media tools.",
};

function buildFallbackRegistry(): RegistryApi {
  const grouped = new Map<string, ToolSpec>();
  const rows = sourceCatalog as Array<{ category: string; id: string; title: string; inputKinds?: string[] }>;
  for (const row of rows) {
    const category = CATEGORY_IDS.includes(row.category as CategoryId) ? row.category as CategoryId : "utilities";
    const slug = row.id.replace(new RegExp(`^${category}-`), "");
    const existing = grouped.get(slug);
    const curated = CURATED[slug];
    if (existing) {
      existing.alsoIn = [...(existing.alsoIn ?? []), category];
      continue;
    }
    const input = (row.inputKinds?.[0] as ToolSpec["input"]) ?? "text";
    grouped.set(slug, {
      id: slug,
      name: curated?.name ?? row.title,
      description: curated?.description ?? "Runs locally in your browser. No upload, no account.",
      category,
      alsoIn: [],
      keywords: row.title.toLowerCase().split(/\s+/).filter(Boolean),
      input: curated?.input ?? input,
      impl: slug,
      preview: curated?.preview ?? "none",
      exports: curated?.exports ?? ["txt"],
      featured: curated?.featured,
      quick: curated?.quick,
      popular: curated?.popular,
    });
  }
  const TOOLS = [...grouped.values()];
  const CATEGORY_META: CategoryMeta[] = CATEGORY_IDS.map((id, index) => ({
    id,
    label: CATEGORY_LABELS[id],
    description: CATEGORY_DESCRIPTIONS[id],
    count: TOOLS.filter((tool) => tool.category === id || tool.alsoIn?.includes(id)).length,
    index,
    accent: CATEGORY_ACCENTS[id],
    tint: CATEGORY_TINTS[id],
  }));
  const TOOL_BY_ID = new Map(TOOLS.map((tool) => [tool.id, tool]));
  const findTool = (id: string) => TOOL_BY_ID.get(id);
  const toolsForCategory = (id: CategoryId) =>
    TOOLS.filter((tool) => tool.category === id || tool.alsoIn?.includes(id));
  return {
    CATEGORY_META, TOOLS, TOOL_BY_ID, findTool, toolsForCategory,
    FEATURED_IDS: Object.entries(CURATED).filter(([, v]) => v.featured).map(([k]) => k),
    MOST_USED_IDS: ["json-studio", "regex-tester", "image-compress", "word-counter", "pdf-merge", "qr-generator", "csv-studio", "base64", "color-tools", "unit-converter", "diff-checker", "markdown-editor"],
    POPULAR_IDS: Object.entries(CURATED).filter(([, v]) => v.popular).map(([k]) => k),
  };
}

/* ---------------------------- fallback modules ---------------------------- */

function fallbackStorage() {
  const read = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(`local.kit.${key}`);
      return raw === null ? fallback : JSON.parse(raw) as T;
    } catch { return fallback; }
  };
  const write = (key: string, value: unknown) => {
    try { localStorage.setItem(`local.kit.${key}`, JSON.stringify(value)); } catch { /* quota */ }
  };
  let prefs = read<Preferences>("preferences", DEFAULT_PREFERENCES);
  return {
    getPreferences: async () => prefs,
    setPreferences: async (patch: Partial<Preferences>) => { prefs = { ...prefs, ...patch }; write("preferences", prefs); return prefs; },
    getFavorites: async () => read<string[]>("favorites", []),
    addFavorite: async (id: string) => { const next = [...new Set([id, ...read<string[]>("favorites", [])])]; write("favorites", next); return next; },
    removeFavorite: async (id: string) => { const next = read<string[]>("favorites", []).filter((v) => v !== id); write("favorites", next); return next; },
    getRecentTools: async () => read<string[]>("recentTools", []),
    pushRecentTool: async (id: string) => { const next = [id, ...read<string[]>("recentTools", []).filter((v) => v !== id)].slice(0, 24); write("recentTools", next); return next; },
    clearRecentTools: async () => write("recentTools", []),
    getRecentFiles: async () => read<RecentFileRecord[]>("recentFiles", []),
    addRecentFile: async (file: File | File[], toolId: string) => {
      const incoming = Array.isArray(file) ? file : [file];
      const records: RecentFileRecord[] = incoming.map((item, index) => ({
        id: `${Date.now()}-${index}`, name: item.name, size: item.size, type: item.type,
        kind: item.type.startsWith("image/") ? "image" : "file",
        format: item.name.split(".").pop() ?? "file", toolId, openedAt: Date.now(),
      }));
      write("recentFiles", [...records, ...read<RecentFileRecord[]>("recentFiles", [])].slice(0, 24));
      return Array.isArray(file) ? records : records[0];
    },
    removeRecentFile: async (id: string) => write("recentFiles", read<RecentFileRecord[]>("recentFiles", []).filter((r) => r.id !== id)),
    clearRecentFiles: async () => write("recentFiles", []),
    dropFileCopies: async () => 0,
    saveProject: async (_record?: ProjectRecord | ProjectRecord[]) => undefined,
    getProjects: async () => [] as ProjectRecord[],
    estimateStorage: async (): Promise<StorageEstimate> => ({ usage: 0, quota: 0, records: 0 }),
    eraseAllLocalData: async () => {
      for (const key of Object.keys(localStorage)) if (key.startsWith("local.kit.")) localStorage.removeItem(key);
      prefs = DEFAULT_PREFERENCES;
    },
  };
}

type StorageApi = ReturnType<typeof fallbackStorage>;
type I18nApi = {
  t: (key: string, locale?: string) => string;
  LOCALE_LABELS: Record<string, string>;
  isRTL: (locale: string) => boolean;
};

const fallbackI18n: I18nApi = {
  t: (key) => {
    const leaf = key.split(".").pop() ?? key;
    const human = leaf.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
    return human;
  },
  LOCALE_LABELS: { en: "English", zh: "中文", ja: "日本語", es: "Español", fr: "Français", de: "Deutsch", hi: "हिन्दी", ar: "العربية" },
  isRTL: (locale) => locale === "ar",
};

/* ------------------------------- state ------------------------------------ */

const state: {
  registry: RegistryApi;
  storage: StorageApi;
  i18n: I18nApi;
  search: typeof fallbackSearch | null;
  shortcuts: ((handlers: ShortcutHandlers) => void | (() => void)) | null;
  coreLoaded: boolean;
} = {
  registry: buildFallbackRegistry(),
  storage: fallbackStorage(),
  i18n: fallbackI18n,
  search: null,
  shortcuts: null,
  coreLoaded: false,
};

let initPromise: Promise<void> | null = null;

export function registry(): RegistryApi { return state.registry; }
export function i18n(): I18nApi { return state.i18n; }
export function isCoreLoaded(): boolean { return state.coreLoaded; }

export function t(key: string, locale = "en"): string {
  try { return state.i18n.t(key, locale); } catch { return fallbackI18n.t(key, locale); }
}

/** Load real core modules when they exist. Safe to call more than once. */
export function initCore(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const [reg, sto, sea, i18, sho] = await Promise.allSettled([
      import("../../core/registry"),
      import("../../core/storage"),
      import("../../core/search"),
      import("../../core/i18n"),
      import("../../core/shortcuts"),
    ]);
    if (reg.status === "fulfilled" && reg.value && Array.isArray((reg.value as { TOOLS?: unknown }).TOOLS)) {
      const value = reg.value as Partial<RegistryApi>;
      const map = value.TOOL_BY_ID instanceof Map
        ? value.TOOL_BY_ID
        : new Map(Object.entries((value.TOOL_BY_ID as Record<string, ToolSpec>) ?? {}));
      state.registry = {
        CATEGORY_META: value.CATEGORY_META ?? state.registry.CATEGORY_META,
        TOOLS: value.TOOLS ?? state.registry.TOOLS,
        TOOL_BY_ID: map,
        findTool: value.findTool ?? ((id: string) => map.get(id)),
        toolsForCategory: value.toolsForCategory ?? ((id: CategoryId) => state.registry.TOOLS.filter((tool) => tool.category === id || tool.alsoIn?.includes(id))),
        FEATURED_IDS: value.FEATURED_IDS ?? state.registry.FEATURED_IDS,
        MOST_USED_IDS: value.MOST_USED_IDS ?? state.registry.MOST_USED_IDS,
        POPULAR_IDS: value.POPULAR_IDS ?? state.registry.POPULAR_IDS,
      };
    }
    if (sto.status === "fulfilled" && sto.value) {
      const value = sto.value as Partial<StorageApi>;
      state.storage = { ...state.storage, ...value } as StorageApi;
    }
    if (sea.status === "fulfilled" && sea.value && typeof (sea.value as { searchAll?: unknown }).searchAll === "function") {
      state.search = sea.value as unknown as typeof fallbackSearch;
    }
    if (i18.status === "fulfilled" && i18.value) {
      const value = i18.value as Partial<I18nApi>;
      state.i18n = {
        t: (key, locale) => typeof value.t === "function" ? value.t(key, locale) : fallbackI18n.t(key, locale),
        LOCALE_LABELS: value.LOCALE_LABELS ?? fallbackI18n.LOCALE_LABELS,
        isRTL: value.isRTL ?? fallbackI18n.isRTL,
      };
    }
    if (sho.status === "fulfilled" && sho.value && typeof (sho.value as { installGlobalShortcuts?: unknown }).installGlobalShortcuts === "function") {
      state.shortcuts = (sho.value as { installGlobalShortcuts: (h: ShortcutHandlers) => void | (() => void) }).installGlobalShortcuts;
    }
    // Vite glob keeps this safe while the generated manifest is absent.
    const manifestFiles = import.meta.glob<{ SURFACE_LOADERS: Record<string, () => Promise<{ default: FeatureSurface }>> }>(
      "../../core/surface-manifest.generated.ts",
    );
    const loadManifest = Object.values(manifestFiles)[0];
    if (loadManifest) {
      try {
        const module = await loadManifest();
        await Promise.all(Object.entries(module.SURFACE_LOADERS ?? {}).map(async ([impl, loader]) => {
          try {
            const surface = await loader();
            if (typeof surface.default === "function") registerSurface(impl, surface.default);
          } catch { /* a broken surface must not block the app */ }
        }));
      } catch { /* generated manifest not available yet */ }
    }
    state.coreLoaded = [reg, sto, sea, i18, sho].some((result) => result.status === "fulfilled");
  })();
  return initPromise;
}

/* ------------------------------ storage API -------------------------------- */

export const storage = {
  prefs: async (): Promise<Preferences> => {
    try { return (await state.storage.getPreferences()) ?? DEFAULT_PREFERENCES; } catch { return DEFAULT_PREFERENCES; }
  },
  setPrefs: async (patch: Partial<Preferences>): Promise<Preferences> => {
    try { return await state.storage.setPreferences(patch); } catch { return patch as Preferences; }
  },
  favorites: async (): Promise<string[]> => {
    try { return (await state.storage.getFavorites()) ?? []; } catch { return []; }
  },
  addFavorite: async (id: string): Promise<string[]> => {
    try { return (await state.storage.addFavorite(id)) ?? [id]; } catch { return [id]; }
  },
  removeFavorite: async (id: string): Promise<string[]> => {
    try { return (await state.storage.removeFavorite(id)) ?? []; } catch { return []; }
  },
  recentTools: async (): Promise<string[]> => {
    try { return (await state.storage.getRecentTools()) ?? []; } catch { return []; }
  },
  pushRecentTool: async (id: string): Promise<string[]> => {
    try { return (await state.storage.pushRecentTool(id)) ?? [id]; } catch { return [id]; }
  },
  clearRecentTools: async (): Promise<void> => { try { await state.storage.clearRecentTools(); } catch { /* noop */ } },
  recentFiles: async (): Promise<RecentFileRecord[]> => {
    try { return (await state.storage.getRecentFiles()) ?? []; } catch { return []; }
  },
  addRecentFile: async (files: File | File[], toolId: string) => {
    try { return await state.storage.addRecentFile(files, toolId); } catch { return null; }
  },
  removeRecentFile: async (id: string): Promise<void> => { try { await state.storage.removeRecentFile(id); } catch { /* noop */ } },
  clearRecentFiles: async (): Promise<void> => { try { await state.storage.clearRecentFiles(); } catch { /* noop */ } },
  dropFileCopies: async (): Promise<number> => { try { return await state.storage.dropFileCopies(); } catch { return 0; } },
  estimate: async (): Promise<StorageEstimate> => {
    try { return (await state.storage.estimateStorage()) ?? { usage: 0, quota: 0, records: 0 }; }
    catch { return { usage: 0, quota: 0, records: 0 }; }
  },
  saveProject: async (record: ProjectRecord | ProjectRecord[]): Promise<void> => {
    try { await state.storage.saveProject(record); } catch { /* noop */ }
  },
  projects: async (): Promise<ProjectRecord[]> => {
    try { return (await state.storage.getProjects()) ?? []; } catch { return []; }
  },
  eraseAll: async (): Promise<void> => { try { await state.storage.eraseAllLocalData(); } catch { /* noop */ } },
};

/* -------------------------------- shortcut API ---------------------------- */

export function installShortcuts(handlers: ShortcutHandlers): () => void {
  if (state.shortcuts) {
    try {
      const cleanup = state.shortcuts(handlers);
      if (typeof cleanup === "function") return cleanup;
    } catch { /* fall through to local listener */ }
  }
  // Local fallback for the documented core shortcuts.
  const onKey = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const typing = !!target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (mod && key === "k") { event.preventDefault(); handlers.onSearch?.(); }
    else if (mod && key === "o") { event.preventDefault(); handlers.onOpen?.(); }
    else if (mod && key === "e") { event.preventDefault(); handlers.onExport?.(); }
    else if (mod && event.key === "Enter") { event.preventDefault(); handlers.onRun?.(); }
    else if (event.key === "Escape") {
      if (handlers.onEscape) handlers.onEscape();
      else handlers.onClose?.();
    }
    else if (event.shiftKey && event.key === "?") { event.preventDefault(); handlers.onShortcuts?.(); }
    else if (!typing && event.key === "/") {
      event.preventDefault();
      if (handlers.onSlash) handlers.onSlash();
      else handlers.onFocusSearch?.();
    }
    else if (mod && key === "s") { event.preventDefault(); handlers.onSave?.(); }
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

/* -------------------------------- search API ------------------------------ */

function fallbackSearch(query: string, ctx: SearchContext): SearchResult {
  const needle = query.trim().toLowerCase();
  const items: SearchItem[] = [];
  const push = (group: string, kind: string, label: string, subtitle: string | undefined, href: string, toolId: string | undefined, score: number, id: string) => {
    items.push({ id: `${group}-${id}`, group, kind, label, subtitle, href, toolId, score });
  };
  const words = needle.split(/\s+/).filter(Boolean);
  const match = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  if (!needle) {
    (ctx.favorites ?? []).slice(0, 5).forEach((id) => {
      const tool = ctx.tools.find((candidate) => candidate.id === id);
      if (tool) push("favorites", "tool", tool.name, tool.description, `/tools/${tool.id}/`, tool.id, 100, tool.id);
    });
    (ctx.recentTools ?? []).slice(0, 5).forEach((id) => {
      const tool = ctx.tools.find((candidate) => candidate.id === id);
      if (tool) push("recent", "tool", tool.name, tool.description, `/tools/${tool.id}/`, tool.id, 90, tool.id);
    });
  } else {
    ctx.tools.forEach((tool) => {
      const title = tool.name.toLowerCase();
      if (match(`${title} ${tool.description} ${tool.keywords.join(" ")}`)) {
        const score = (title.startsWith(needle) ? 120 : 60) + tool.keywords.filter((k) => k.includes(needle)).length;
        push("tools", "tool", tool.name, `${ctx.categories.find((c) => c.id === tool.category)?.label ?? tool.category} · ${tool.description}`, `/tools/${tool.id}/`, tool.id, score, tool.id);
      }
    });
    ctx.categories.forEach((category) => {
      if (match(category.label)) push("categories", "category", category.label, `${category.count} tools`, `/${category.id}/`, undefined, 80, category.id);
    });
    ([["favorites", "Favorites"], ["recent", "Recent"], ["settings", "Settings"], ["privacy", "Privacy"], ["contact", "Contact"], ["shortcuts", "Shortcuts"]] as const).forEach(([id, label]) => {
      if (match(label)) push("navigation", "page", label, "Workspace", `/${id}/`, undefined, 70, id);
    });
  }
  const ordered = items.sort((a, b) => b.score - a.score).slice(0, ctx.limit ?? 40);
  const labels: Record<string, string> = {
    favorites: "Favorites", recent: "Recent", navigation: "Navigation",
    categories: "Categories", recentFiles: "Recent files", tools: "Tools",
  };
  const groups: SearchGroup[] = [];
  for (const id of ["favorites", "recent", "navigation", "categories", "recentFiles", "tools"]) {
    const groupItems = ordered.filter((item) => item.group === id);
    if (groupItems.length) groups.push({ id, label: labels[id] ?? id, items: groupItems });
  }
  return { groups, items: ordered, total: ordered.length };
}

export function search(query: string, ctx: SearchContext): SearchResult {
  if (!state.search) return fallbackSearch(query, ctx);
  try {
    const raw = (state.search as unknown as { searchAll: (q: string, c: SearchContext) => unknown }).searchAll(query, ctx);
    const result = raw as Partial<SearchResult> | Promise<Partial<SearchResult>> | undefined;
    if (result && typeof (result as Promise<Partial<SearchResult>>).then === "function") {
      // searchAll is synchronous by contract; keep the UI responsive if it is not.
      void (result as Promise<Partial<SearchResult>>).then(() => undefined).catch(() => undefined);
      return fallbackSearch(query, ctx);
    }
    const value = result as Partial<SearchResult> | undefined;
    const items = Array.isArray(value?.items) ? value.items : [];
    const groups = Array.isArray(value?.groups)
      ? value.groups.map((group) => ({
          id: (group as { id?: string; key?: string }).id ?? (group as { key?: string }).key ?? "group",
          label: (group as { label?: string; title?: string }).label ?? (group as { title?: string }).title ?? "Group",
          items: Array.isArray((group as { items?: SearchItem[] }).items) ? (group as { items: SearchItem[] }).items : [],
        }))
      : [];
    return { groups, items, total: value?.total ?? items.length };
  } catch {
    return fallbackSearch(query, ctx);
  }
}
