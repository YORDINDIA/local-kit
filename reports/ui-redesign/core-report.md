# Core systems report

Scope: persistence, i18n, search, shortcuts, worker RPC, manifest generator and service worker.
All files are inside the task-2 write scope. Lead-owned files (`types.ts`, `routes.ts`, `runner.ts`,
`ui-contract.tsx`, `impl-manifest.generated.ts`) were not edited. `surface-manifest.generated.ts`
is produced only by the generator; during development generation was redirected with
`CORE_MANIFEST_OUT` so the placeholder stayed untouched.

## 1. `src/core/storage.ts`

Database: `everything-local`, version 3. Stores: `kv`, `favorites`, `recents`, `projects`,
`files`, `pdfSessions`, `pdfBlobs`. Each store holds `{ key, value }` records. IndexedDB is opened
lazily and cached. A memory `Map` mirror is written on every write and used when IndexedDB is
absent or an operation fails.

Public API:

| Export | Signature | Notes |
| --- | --- | --- |
| `readLocal` | `(store, key, fallback) => Promise<T>` | Generic record read; memory fallback |
| `writeLocal` | `(store, key, value) => Promise<void>` | Generic record write |
| `deleteLocal` | `(store, key) => Promise<void>` | Removes key from both backends |
| `readAllLocal` | `(store) => Promise<T[]>` | All values in a store |
| `clearStore` | `(store) => Promise<void>` | Clears one store |
| `getPreferences` | `() => Promise<Preferences>` | Merges `DEFAULT_PREFERENCES`; validates theme |
| `setPreferences` | `(patch: Partial<Preferences>) => Promise<Preferences>` | Merge and persist |
| `getFavorites` | `() => Promise<string[]>` | Most recent first |
| `addFavorite` | `(toolId) => Promise<string[]>` | Dedupes, unshifts |
| `removeFavorite` | `(toolId) => Promise<string[]>` | Returns new list |
| `getRecentTools` | `() => Promise<string[]>` | Sorted by use order |
| `pushRecentTool` | `(toolId) => Promise<string[]>` | Dedupes, caps at 12 |
| `clearRecentTools` | `() => Promise<void>` | Clears tool history |
| `addRecentFile` | `(File, toolId, opts?) => Promise<RecentFileRecord>` and `(File[], toolId, opts?) => Promise<RecentFileRecord[]>` | Max 12 per call, 24 total; evicts oldest |
| `getRecentFiles` | `() => Promise<RecentFileRecord[]>` | Reads the id index, then records |
| `removeRecentFile` | `(id) => Promise<boolean>` | Removes index entry and record; returns false when the row delete fails on persistent storage |
| `clearRecentFiles` | `() => Promise<void>` | Removes all recent file records |
| `dropFileCopies` | `() => Promise<number>` | Strips stored blobs; `pdfBlobs` left alone |
| `saveProject` | `(project?: ProjectRecord \| ProjectRecord[]) => Promise<void>` | Upsert; caps at 60 |
| `getProjects` | `() => Promise<ProjectRecord[]>` | Newest first |
| `removeProject` | `(id) => Promise<void>` | Extra helper |
| `savePdfSession` | `(PdfSessionRecord) => Promise<void>` | Keyed by session id |
| `getPdfSession` | `(id) => Promise<PdfSessionRecord \| undefined>` | Single session |
| `getPdfSessions` | `() => Promise<PdfSessionRecord[]>` | Extra helper |
| `estimateStorage` | `() => Promise<{ usage, quota, records }>` | `navigator.storage.estimate` with local approximation |
| `eraseAllLocalData` | `() => Promise<void>` | Clears memory and every store |

Privacy rules:

- `makeThumbnail` skips non-images, SVG, and files above 60 MB. It draws to `OffscreenCanvas`
  (or a DOM canvas fallback) at max side 240 and encodes JPEG quality 0.72 as a data URL.
- Raw `Blob` data is written only when `preferences.keepFileCopies` is true, or when
  `opts.keepCopy` overrides it. `rememberFiles: false` skips persistence entirely.
- `dropFileCopies` removes only the blob field of recent-file records. It does not clear
  `pdfBlobs`, which belongs to PDF sessions.

## 2. `src/core/i18n.ts`

- `SUPPORTED_LOCALES`, `LOCALE_LABELS`, `normalizeLocale(locale?)`, `isRTL(locale?)`.
- `t(key, locale = "en", vars?)` returns a translation, then the English string, then a
  humanized label. `{name}` placeholders are substituted from `vars`.
- `DICTIONARIES` exposes all eight dictionaries (`en`, `zh`, `ja`, `es`, `fr`, `de`, `hi`, `ar`).
- All keys requested by the UI agent are present: `nav.*`, `action.*`, `status.*`, `home.*`,
  `category.*`, `tool.*`, `pages.*`, `palette.*`, `common.*`, plus search group labels
  `group.favorites`, `group.recent`, `group.navigation`, `group.categories`,
  `group.recentFiles`, `group.tools` and extra action/status keys. Common labels have real
  translations in every locale. Tool metadata is intentionally not translated.

## 3. `src/core/search.ts`

- `normalizeText` strips diacritics and folds case; `tokenize` adds bigrams for CJK runs.
- `scoreTool` weights name 10, id 7, keywords 5, description 3, category 2, action 2.
  Prominence bonuses (featured/popular/quick) apply only to tools that matched.
- `rankTools(query, tools)` returns sorted `ToolSpec[]`; empty query sorts by prominence.
- `searchAll(query, ctx)` returns
  `{ groups: [{ id, label, items }], items, total }` with fixed group order
  Favorites, Recent, Navigation, Categories, Recent files, Tools. Empty groups are omitted.
  Promoted tools are not repeated in the Tools group. `MAX_RESULTS = 40`.
- `formatBytes(bytes)` is exported for UI use.

## 4. `src/core/shortcuts.ts`

`installGlobalShortcuts(handlers)` installs `keydown`, `keyup` and `blur` listeners and returns a
cleanup function. Handler names match the UI contract exactly and add editor handlers.

- Global: mod+K (`onSearch` or `onFocusSearch`), mod+O (`onOpen`), mod+V (`onPaste`),
  shift+? (`onShortcuts`), `/` (`onSlash` or `onFocusSearch`), Escape
  (`onEscape` or `onClose` or `onCancel`), mod+Enter (`onRun`).
- Editor: mod+Z / mod+Shift+Z (`onUndo` / `onRedo`), mod+S (`onSave`), mod+E (`onExport`),
  mod+0 (`onZoomReset`), mod+1 (`onZoomFit` or `onZoomReset`), mod+plus/minus
  (`onZoomIn` / `onZoomOut`), hold Space (`onPan(true/false)`), Delete/Backspace (`onDelete`).
- Photo tools: `v c t r o a b e` call `onPhotoTool(key)`.
- Extra: mod+Shift+L (`onToggleTheme`), mod+Shift+H (`onHome`), `editorActive?()` and
  `enabled?()` gates.
- Bare keys never fire in `input`, `textarea`, `select`, `contenteditable`, `[role="textbox"]`
  or `[data-typing]`. mod+V is suppressed while typing so native paste still works.
  Cleanup releases a held pan state.

## 5. Worker RPC (`src/core/worker/`)

- `protocol.ts` defines `run`, `cancel`, `ping`, `progress`, `done` and `error` messages.
- `client.ts` exports `runInWorker(implId, input, options?, onProgress?, signal?)`,
  `runOnMainThread(...)`, `supportsWorkerExecution()` and `terminateWorker()`.
  The worker is a lazy shared instance created with
  `new Worker(new URL("./entry.ts", import.meta.url), { type: "module" })`.
  Progress and completion are routed by numeric request id. `AbortSignal` is not cloneable:
  cancellation posts a `cancel` message. Main-thread fallback is used for `@main-thread`
  implementations, missing `Worker` or missing `OffscreenCanvas`.
- `entry.ts` imports the generated `IMPL_LOADERS`, caches implementations, exposes
  `OffscreenCanvas` natively in the worker, forwards `onProgress`, aborts on cancel and
  posts a single `done` or `error` per run.
- `RunOptions` accepts either a plain options record or a `ToolSpec`-like object with `preset`.
  Presets are merged with input options before dispatch.

## 6. `scripts/generate-impl-manifest.mjs`

- Recursively scans `src/features/**/*.ts`; impl id is the file basename without `.ts`.
- Skips `*.d.ts`, `*.tsx`, files under `helpers/`, `shared/`, `internal/`, `utils/`, `_shared/`
  or any `_`-prefixed segment/filename, and `.ts` files without a default export.
- Detects `// @main-thread` in the first five lines.
- Scans `src/features/**/*.surface.tsx` into `SURFACE_LOADERS` keyed by the basename before
  `.surface`.
- Writes `src/core/impl-manifest.generated.ts` and `src/core/surface-manifest.generated.ts`.
  Import specifiers are relative to `src/core` without file extensions and are independent of
  the process cwd. Duplicate impl or surface ids print every conflicting path and exit 1.
- `CORE_MANIFEST_OUT=<dir>` redirects both outputs for isolated testing.

## 7. `public/sw.js`

- Precache list is `self.__PRECACHE__` when injected by `generate-routes.mjs`, otherwise
  `["./", "./index.html"]`. Cache name is `local-kit-v<fnv1a(list)>`, so a manifest change
  rotates the cache.
- Install precaches same-origin entries with `Promise.allSettled` then `skipWaiting`.
  Activate deletes old `local-kit-*` caches then `clients.claim`.
- Fetch is same-origin GET only; range requests are left to the browser. Navigations use
  network-first with an `index.html` fallback. Hashed assets under `/assets/` or with a long
  hash before the extension use stale-while-revalidate. Other requests use network-first.
  Every `cache.put` runs inside an `event.waitUntil` promise.

## Test evidence

- `npx vitest run tests/core --reporter=verbose`: 2 files, 11 tests passed.
  Coverage: storage memory fallback (preferences, favorites, recent tools, recent files with
  12-per-call and 24-total caps, no raw blobs by default, projects, erasure), i18n translations
  and fallbacks, diacritic-insensitive ranking and false-positive rejection, group ordering and
  40-item cap, shortcut dispatch with typing guards and cleanup, worker main-thread fallback
  with options merge, progress and aborted signal.
- `node --check public/sw.js`: OK. `node --check scripts/generate-impl-manifest.mjs`: OK.
- Manifest generator fixture: duplicate ids in two families printed both paths and exited 1;
  after removing the duplicate, one impl loader, one main-thread id and one surface loader were
  generated with cwd-independent relative import paths.
- Real workspace generation with `CORE_MANIFEST_OUT=/tmp/core-manifest-final`: 164 impl loaders,
  1 main-thread impl, 0 surfaces (feature agents were still writing `.surface.tsx` files).
- `npx tsc -p tsconfig.app.json --noEmit`: no errors in any task-2 file. Remaining errors were
  in other agents' files (`src/features/**/helpers`, `src/ui/lib/bridge.ts` missing
  `../../core/registry`, `src/ui/components/CommandPalette.tsx` category typing).

## Gaps and integration notes

- IndexedDB happy path was not exercised in jsdom; only the memory fallback is unit-tested.
  A browser test should confirm version-3 upgrades and blob storage with `keepFileCopies`.
- Real module-worker execution and `OffscreenCanvas` progress/cancellation were not exercised
  in a browser; jsdom has no `Worker`, so only the fallback path is covered.
- The service worker was syntax-checked but not driven in a browser. `generate-routes.mjs`
  must inject `self.__PRECACHE__ = ["..."]` (same-origin URLs) into `public/sw.js` at build.
- `surface-manifest.generated.ts` is empty until feature agents add `*.surface.tsx` files and
  lead runs `npm run generate:impls`.
- UI bridge on `saveProject` currently has no wrapper and calls no-argument `saveProject`;
  the signature was made optional so the bridge typechecks. Add a wrapper if UI needs project
  saving.
- Tool metadata is not localized; only interface chrome is translated.
