# Existing implementation audit (pre-rebuild)

Read-only audit of the Vite/React/TS skeleton before the rebuild.

## Keep

- Hash router shape in `src/App.tsx:40-60` (replace with path routing but same parseRoute/go idea).
- Thin IndexedDB wrapper in `src/storage.ts:25-60` (extend with versioned stores and error reporting; never persist file contents by default).
- Real runner seeds in `src/toolRunners.ts`: base64 encode/decode, uuid, regex, password rejection sampling, timestamp, text counts, PDF text-to-PDF via `pdf-lib`.
- Installed libraries worth reusing: `pdf-lib`, `papaparse`, `fflate`, `pdfjs-dist`, `lucide-react`.

## Rewrite / delete

- `src/catalog.ts`: 162 curated seeds + 588 source-only entries = 750 tools; 728 are stubs. `runnerFor()` guesses capability from category/title; delete it. `sourceCatalog.json` has 694 rows, all `runner:"identity"`, all description `Runs locally in your browser.`, all `inputKinds:["text"]`; 546 unique titles. Keep the file only as a machine-readable slug/title/category seed.
- `src/toolRunners.ts`: strict dispatch, no `?? identityRunner` fallback. Split into features by domain; add options/progress/cancel.
- `src/App.tsx:233-307`: single 2,778-character JSX line for the tool workspace. Replace with composable `ToolSurface` components: options panel, preview, copy, export, progress, cancel, batch input, universal drop.
- `public/sw.js`: precaches only `./` and `./index.html`; JS/CSS chunks not cached; `cache.put` not in `waitUntil`; network-first caches query strings indefinitely. Generate precache list from build manifest and use stale-while-revalidate for hashed assets.
- `src/styles.css`: declares DM Sans/Space Mono but never loads them; several text colours fail WCAG AA (`#6a777c` on paper 4.33:1, `#9aa6a7` 2.43, `#a4afae` 2.19, `#a9b3b1` 2.15, `#99a5a5` 2.54, `#8c9899` 2.79). Replace with self-hosted variable fonts and accessible tokens.
- `src/App.tsx:311`: static Settings rows with no controls; replace with real preferences.
- `scripts/check-catalog.mjs`: checks only count and unique IDs; extend to reject placeholders, identity runner, missing schemas.

## Correctness bugs to avoid repeating

- All 14 unit tools returned `0.621371192237334` because `ToolInput.value/fromUnit/toUnit` were never supplied.
- All 58 text tools echoed input unchanged; `Sort Lines`, `Extract URLs`, `Case Converter` etc. did nothing.
- CSV parser split on commas and broke on quoted commas; use PapaParse.
- Hash Generator promised SHA-1/256/384/512/HMAC but only did SHA-256.
- File Hash showed 32 hex bytes instead of a hash.
- Silent runner fallback turned typos into echo.
- `Reading Time` reported 1 minute for empty input.
- Side effects inside `setState` updaters caused duplicate writes in StrictMode; stale read could overwrite a newer write.
- Root-absolute `/assets/local-pulse.png` broke under a subpath deployment.
- No error boundary; any render error blanked the app.
- `Keyboard Inspector` returned a static sentence with no key listener.

## Missing interactions

Universal drop anywhere on the page, folder drop, multi-file input, file/image paste, working Cmd+O, Cmd+V, Run/Download shortcuts, shortcut dialog, tool options UI, real previews, copy action, export format menu, cancel button, progress callbacks, batch results as ZIP, recent files with names/sizes/thumbnails, real settings, language selector, weighted search, draft persistence, theme toggle.

## Privacy status

No `fetch` in app code and no upload endpoint; good. Browser Info prints userAgent/platform (local only). Service worker same-origin only. Keep the invariant and add an automated network assertion.
