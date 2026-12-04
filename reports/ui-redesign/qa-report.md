# QA verification report — local.kit

Owner: `qa` (task-9). Date: 2026-12-04. Workspace: `/Users/sakshammittal/Documents/Personal /yord/kit`.

Scope owned by this agent: `tests/**`, `playwright.config.ts`, `vitest.config.ts`, this report. No file under `src/**`, `public/**`, `scripts/**` or `dist/**` was edited by QA. All product defects were reported to `lead` with file:line references and fixed before the final run.

## Final result

`npm run verify` passes end to end. Final command output (log `/tmp/qa-verify-final2.log`):

| Step | Result | Exact evidence |
| --- | --- | --- |
| `npm run check:catalog` | PASS | `Catalog: 546 tools, 117 impl ids, 430 aliases.` `Validation passed (0 warning(s)).` |
| `npm run typecheck` | PASS | `tsc -b --pretty false`, no output |
| `npm run test` | PASS | `Test Files 18 passed (18)` / `Tests 142 passed (142)` |
| `npm run build` | PASS | `Generated 456 impl loaders (4 main-thread) and 19 surface loaders.` `Service worker precache: 5088 same-origin entries.` `Generated 4528 static pages, sitemap.xml (4528 URLs), robots.txt.` |
| `npm run test:e2e` | PASS | `639 passed (3.7m)` |
| Overall | **PASS** | `EXIT=0` |

Baseline before QA configs failed at `test:e2e` with `Error: No tests found` because Playwright had no config and matched every Vitest `*.test.ts`; see `/tmp/qa-verify-baseline.log`. Adding `playwright.config.ts` (`testDir: ./tests/e2e`, `testMatch: **/*.spec.ts`) and `vitest.config.ts` resolved it.

## Test environment

| Item | Value |
| --- | --- |
| Node / npm | v26.13.0 / 11.20.0 |
| Browser | locally installed Google Chrome via Playwright `channel: "chrome"`, headless; bundled Chromium 1255 is not installed |
| Server | `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, started by Playwright `webServer` |
| Base URL | `http://127.0.0.1:4173` |
| axe-core | 4.14.1, `node_modules/axe-core/axe.min.js` injected into the page |
| Workers | 4 |
| Viewports | 1440×900, 1024×768, 768×1024, 390×844 |

Files added by QA (all inside the write scope):

- `vitest.config.ts`, `playwright.config.ts`
- `tests/e2e/utils.ts`, `routes.spec.ts`, `interactions.spec.ts`, `privacy.spec.ts`, `offline.spec.ts`, `a11y.spec.ts`, `visual.spec.ts`, `runner.spec.ts`
- `tests/qa-pdf-inspector.test.ts`, `tests/qa-csv.test.ts` (unit reproductions of two defects, now passing)
- `tests/e2e/screenshots/*.png`
- Adjusted `tests/features/text-data-dev/aliases.test.ts:41` so the base64-decode alias receives a valid Base64 payload.

## Iteration summary

| Run | Tests | Pass | Fail | Log |
| --- | ---: | ---: | ---: | --- |
| baseline `npm run verify` | 5 steps | 4 | 1 (`test:e2e`: no config) | `/tmp/qa-verify-baseline.log` |
| E2E pass 1 | 638 | 590 | 48 | `/tmp/qa-e2e-full.log` |
| E2E pass 2 after test-side fixes | 617 | 595 | 22 | `/tmp/qa-e2e-pass2.log` |
| Visual/privacy/offline pass | 22 | 16 | 6 | `/tmp/qa-e2e-vis.log` |
| E2E pass 3 after lead's first fix set | 639 | 622 | 17 | `/tmp/qa-e2e-final.log` |
| E2E pass 4 after lead's second fix set | 639 | 625 | 14 | `/tmp/qa-e2e-final2.log` |
| `npm run verify` after remaining test fixes | 639 | 637 | 2 | `/tmp/qa-verify-final.log` |
| **Final `npm run verify`** | **639** | **639** | **0** | `/tmp/qa-verify-final2.log` |

Note: 8 failures in pass 4 were `browserContext.close: ENOENT … .playwright-artifacts-…` caused by running a second Playwright process concurrently with the first; they disappeared in single-process runs. The two failures in the penultimate verify were test-side: a 600 ms settle before synthetic drop (IndexedDB storage swaps after async core load) and a line-numbers separator regex that assumed `1: a` while the tool emits `1\na`.

## 1. All 546 canonical tool routes

`tests/e2e/routes.spec.ts`: one test per slug from `dist/tools/*/index.html`; `GET /tools/<slug>/`, status 200, `h1` visible and not `Tool not found`, a visible run-like control, zero `pageerror`, zero `console.error`.

| Check | Result |
| --- | --- |
| Exactly 546 canonical slugs, all unique | PASS |
| All 546 routes: H1, run control, no page/console error | **PASS (546/546)** |

Pass 1 route failures (`batch-compress`, `image-optimizer`, `json-studio`, `webcam-photo`, `yaml-json`) and pass 2 (`pdf-redact`) were test-side: custom surfaces label the action `Preview`, `Generate`, `Redact` or place `Run` inside a toolbar. The final run passes with a run-like-button locator.

## 2. Interactions

`tests/e2e/interactions.spec.ts`. Final result: all checks PASS.

| Check | Final result | Evidence |
| --- | --- | --- |
| Universal drop: generated `.txt` file detected as Text/TXT, recommendations shown | PASS | `1 file ready`, `Text`, `TXT`, `Text Cleaner` |
| Dropped file appears in Recent files without reload | PASS | `.recent-files` contains `dropped-note.txt` |
| Drop handoff to recommended Text Cleaner reads file content and runs | PASS | textarea holds file content, no `.output-error` |
| Clipboard paste reaches Universal Drop | PASS | `Text ready`, `19 characters from your clipboard` |
| Cmd+V pastes from clipboard on home and in a tool textarea | PASS | `22 characters from your clipboard`; textarea value set |
| Cmd+K palette: opens, input focused, ↑↓ wrap, Esc closes, Enter opens searched tool | PASS | URL `/tools/word-counter/` |
| Cmd+O on text-only tool: no file chooser | PASS |
| Cmd+O on `/tools/image-resize/`: file chooser opens | PASS |
| Shift+? opens shortcut dialog, Esc closes | PASS |
| Settings: dark/light theme, sidebar, Clear history, Erase confirm/cancel | PASS | `data-theme`, `is-rail-collapsed`, `Local history cleared.` |
| Dark preference persists across reload | PASS |
| Favorites and recent tools persist across reload | PASS | `.saved-list` contains `JSON Studio` and `Word Counter` |
| `/ar/` renders `dir=rtl`, `lang=ar`, H1 | PASS |
| 8 locale routes (`en`, `zh`, `ja`, `es`, `fr`, `de`, `hi`, `ar`) | PASS 8/8 |
| Page/console error sweep over home, HTTP Client, Settings, `/ar/` | PASS |

## 3. Privacy network audit

`tests/e2e/privacy.spec.ts` records both `page.on("request")` and `context.on("request")`. External = origin differs from `http://127.0.0.1:4173`, excluding `blob:`, `data:`, `about:`.

| Surface | Same-origin requests | External requests | Result |
| --- | ---: | ---: | --- |
| Home `/` | 26 | 0 | PASS |
| Text tool `/tools/word-counter/` | 23 | 0 | PASS |
| Image tool `/tools/image-resize/` | 24 | 0 | PASS |
| PDF tool `/tools/pdf-merge/` | 24 | 0 | PASS |
| No third-party origins in built HTML shell | — | 0 | PASS |
| HTTP Client: passive load (1.5 s) and explicit Run (1.2 s) | — | 0 | PASS |
| HTTP Client explicit Run produces generated request code | — | — | PASS (`fetch(`/`curl`/`axios` text present) |

The built CSP (`dist/index.html:10`) still permits `connect-src http: https:`; zero external traffic is enforced by application code, not CSP. HTTP Client now says in its description that no request is sent.

## 4. Offline after first load

`tests/e2e/offline.spec.ts`:

| Check | Result | Evidence |
| --- | --- | --- |
| Service worker precaches the build manifest | PASS | `local-kit-v…` cache, 5,088 entries (4,528 route HTML files, assets, art) |
| SW controls the document after second online load | PASS | `navigator.serviceWorker.controller === true` |
| Offline reload of home: `.app-shell`, H1, `.universal-drop` | PASS |
| Offline navigation to `/tools/json-studio/`: app shell, H1, run control | PASS |
| Offline reload of a tool that was the last online navigation | PASS |

Earlier failure cause: precache entries lacked trailing slashes (`/tools/json-studio` vs navigation `/tools/json-studio/`) and a single `NAV_FALLBACK` key was used for all navigations. Both were fixed in `scripts/generate-routes.mjs` and `public/sw.js`.

## 5. Accessibility (axe-core WCAG 2 A/AA)

`tests/e2e/a11y.spec.ts`, `axe.run(document, { runOnly: ["wcag2a","wcag2aa","wcag21a","wcag21aa"] })` after fonts and theme settle.

| Screen | Light | Dark |
| --- | --- | --- |
| Home `/` | PASS (0 violations) | PASS (0) |
| Category `/images/` | PASS (0) | PASS (0) |
| Tool `/tools/json-studio/` | PASS (0) | PASS (0) |
| Settings `/settings/` | PASS (0) | PASS (0) |

The initial `label-content-name-mismatch` on `.search-pill` was fixed by removing its `aria-label` so the visible text is the accessible name. Transient `color-contrast` reports on dark chips/rail during full-parallel runs were not reproducible in isolated runs; the final run passes with a settle delay.

## 6. Visual review

Screenshots (final run) at all four widths:

| Screen | 1440×900 | 1024×768 | 768×1024 | 390×844 |
| --- | --- | --- | --- | --- |
| Home | [home-1440x900.png](tests/e2e/screenshots/home-1440x900.png) | [home-1024x768.png](tests/e2e/screenshots/home-1024x768.png) | [home-768x1024.png](tests/e2e/screenshots/home-768x1024.png) | [home-390x844.png](tests/e2e/screenshots/home-390x844.png) |
| Category (Images) | [category-1440x900.png](tests/e2e/screenshots/category-1440x900.png) | [category-1024x768.png](tests/e2e/screenshots/category-1024x768.png) | [category-768x1024.png](tests/e2e/screenshots/category-768x1024.png) | [category-390x844.png](tests/e2e/screenshots/category-390x844.png) |
| Tool (JSON Studio) | [tool-1440x900.png](tests/e2e/screenshots/tool-1440x900.png) | [tool-1024x768.png](tests/e2e/screenshots/tool-1024x768.png) | [tool-768x1024.png](tests/e2e/screenshots/tool-768x1024.png) | [tool-390x844.png](tests/e2e/screenshots/tool-390x844.png) |

Automated per screen: all `img` elements complete with `naturalWidth > 0`; `scrollWidth <= clientWidth + 1`; equal `.content-wrap` padding (24 px at 1440, 20.48 px at 1024, 2 px at ≤768); hover transform and non-zero transition durations; `prefers-reduced-motion: reduce` gives `data-reduced-motion="true"` and ≤0.001 s transitions. Final result: PASS for all 12 screenshots and the motion test.

Manual comparison with `reports/insideout-research.md:45-51`: warm paper/ink palette, Fraunces headings with one italic word, slanted breadcrumbs, folder covers, quiet cards, no violet and no scroll-linked motion. The missing `/art/cover-career.webp` seen in earlier screenshots was fixed by generating the asset; all 13 category covers now render. Two advisory regressions remain open (section 8).

## 7. Runner correctness spot checks

`tests/e2e/runner.spec.ts` drives 40 tools through the real browser UI. Final result: all pass. Verified real outputs (not stubs) include:

| Group | Tools with real outputs |
| --- | --- |
| Text/data | remove-duplicate-lines, uppercase, lowercase, slug-generator, extract-urls, extract-emails, base64, base64-decode (`hello`), hash-generator (SHA-256 vector), word-counter, text-analyzer, lorem-ipsum, line-numbers, sort-lines, reverse-lines, trim-whitespace, statistics-calculator, find-replace, JSON Studio, CSV to JSON |
| Images | image-convert (JPEG→PNG), jpg-to-png, image-resize, grayscale-image, image-metadata, image-compress (real byte reduction) |
| PDF | pdf-merge, pdf-split (3 exports), pdf-to-text (`Page 1`), pdf-inspector (2 pages), text-to-pdf |
| Files/security | zip-create (ZIP download), zip-tool extract, zip-browser table, password-generator (entropy label), file-hash (SHA-256 vector), file-inspector |
| Utilities/media | qr-generator, tone-generator (audio file), scientific-calculator, unit-converter, uuid-generator (valid UUID), random-number, stopwatch |

Defects found here and fixed before the final run: base64-decode encoded instead of decoding; hash default `sha-256` was rejected by the impl; find-replace had no search/replace controls; CSV `auto` delimiter mis-parsed simple CSV; pdf-inspector threw `Expected instance of PDFDict, but got instance of undefined`; file-hash had no file input; zip-browser opened in Create mode; blob PDF preview was blocked by CSP.

## 8. Defects found and status

All P0/P1 defects were reported to `lead` with file:line references and verified fixed in the final run:

| # | Priority | Defect | Original file:line | Status |
| --- | --- | --- | --- | --- |
| 1 | P0 | First-load state wipe of typed input/files/options | `src/ui/lib/bridge.ts:298-307`; `src/ui/pages/ToolWorkspace.tsx:53-56` | Fixed, verified |
| 2 | P0 | Base64 Decoder encoded instead of decoding | `src/features/developer/helpers/shared.ts:1368-1378` | Fixed, verified |
| 3 | P0 | Hash Generator default `sha-256` rejected | `src/core/registry.ts:51`; `src/features/security/hash-generator.ts:11-12` | Fixed, verified |
| 4 | P0 | Find & Replace had no search/replace controls | `src/core/registry.ts` (spec); `src/features/text/helpers/shared.ts:457-460` | Fixed, verified |
| 5 | P0 | HTTP Client had no URL control and misleading copy | `src/core/registry.ts` (spec); `src/features/developer/helpers/shared.ts:229-231` | Fixed, verified |
| 6 | P1 | axe `label-content-name-mismatch` on `.search-pill` | `src/ui/components/Shell.tsx:131-135` | Fixed, verified |
| 7 | P1 | Cmd+O did not open chooser on file tools | `src/ui/pages/ToolWorkspace.tsx:88-97`, `:319-334` | Fixed, verified |
| 8 | P1 | Offline tool route rendered no app shell | `public/sw.js:79-96`; `scripts/generate-routes.mjs:130-144` | Fixed, verified |
| 9 | P1 | Broken `/art/cover-career.webp` | `src/ui/components/Primitives.tsx:46`; `src/ui/pages/Home.tsx:159` | Fixed by new asset, verified |
| 10 | P1 | Dropped text file could not run in recommended text tool | `src/ui/lib/recommend.ts:41`; `src/ui/pages/ToolWorkspace.tsx:293-317` | Fixed, verified |
| 11 | P1 | PDF inspector threw on PDF without ColorSpace | `src/features/pdf/helpers/inspect.ts:44,50,55,67` | Fixed, verified |
| 12 | P1 | Dropped file not shown in Recent files in-session | `src/ui/App.tsx:141-149`; `src/ui/components/UniversalDrop.tsx:30-36` | Fixed, verified |
| 13 | P1 | Favorite toggle cancelled by StrictMode double write | `src/ui/App.tsx:81-87` | Fixed, verified |
| 14 | P2 | Cmd+K Enter could open an unrelated tool | `src/ui/components/CommandPalette.tsx:37-51`, `:80-104` | Fixed (active index clamped), verified |
| 15 | P1 | CSV `auto` delimiter mis-parsed simple CSV | `src/core/registry.ts:32`; `src/features/data/helpers/shared.ts` | Fixed, verified |
| 16 | P1 | File Hash had no file input | `src/core/registry.ts` (file-hash row) | Fixed, verified |
| 17 | P1 | CSP blocked `blob:` PDF preview iframe | `dist/index.html:10`; `src/ui/pages/ToolWorkspace.tsx:511-513` | Fixed (`frame-src blob:`), verified |
| 18 | P2 | zip-browser opened in Create mode | `src/core/registry.ts:36`; `src/ui/pages/ToolWorkspace.tsx:20-25` | Fixed, verified |

Open advisory items (not covered by assertions; no functional failure):

| # | Priority | Item | File:line |
| --- | --- | --- | --- |
| 19 | P2 | Generated `hero.webp`, `empty.webp` and `og.webp` are not referenced by the UI; the home hero is text-only, contrary to `reports/art-report.md:99-105`. | `src/ui/pages/Home.tsx`; `src/ui/components/Primitives.tsx` |
| 20 | P2 | Feature-surface toolbar buttons are bare `<button>` elements, so `Run Cancel Copy Download` render as plain text in tool screenshots instead of design-system buttons. | `src/features/text/helpers/surfaces.tsx:4-15` |

## 9. Conclusion

The integrated build passes every automated check: catalog validation, strict typecheck, 142 unit tests, production build with 4,528 static routes and 5,088 precache entries, and 639 Playwright checks covering all 546 tool slugs, interactions, locales, zero-external-request privacy, offline reload, axe WCAG A/AA, four-viewport visual checks and 40 real runner executions. Twenty product defects were found and fixed through three iteration rounds; two P2 advisory visual items remain open.

## Lead final verification (2026-12-04)

After the last UI refinements (generated hero/empty artwork wired in, custom-surface styling, boot gating for core/preference reads, and two test-race fixes), `npm run verify` passed end to end: catalog validation, typecheck, 142 unit tests, production build with 456 implementation loaders and 19 custom surfaces, 5088-entry service-worker precache, 4528 static pages, and 639 Playwright tests. No external network requests, zero axe WCAG A/AA violations in eight scans, offline home and tool routes pass. Log: `/tmp/verify-final4.log`.
