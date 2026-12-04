# UI report — local.kit

Scope: `src/ui/**`, `src/styles/**`, `src/main.tsx`, this report. No lead-owned file was changed.

## What was built

A production React UI for a local-first browser toolbox. The root component is `src/ui/App.tsx` (default export). `src/main.tsx` imports variable fonts, styles and that root directly; `src/App.tsx` is left to the lead.

### Component list

| Area | Files | Notes |
| --- | --- | --- |
| Shell | `../src/ui/components/Shell.tsx` | 72px sticky rail (Home, Favorites, Recent, 13 categories, footer Privacy / Settings / Contact), 52px sticky top bar (wordmark, slanted breadcrumb separators, search pill with ⌘K, language picker, Local badge popover, theme toggle, shortcuts), skip link, mobile bottom tab bar below 900px, drawer below 720px. |
| Palette | `../src/ui/components/CommandPalette.tsx` | Uses `searchAll` through the bridge. Groups, wrap-around arrow keys, scroll to nearest, Enter opens, Escape/backdrop closes, fade-in only, empty state. |
| Shared pieces | `../src/ui/components/Primitives.tsx` | AccentHeading (one italic final word), SectionHead, StatusPulse, CoverArt, CategoryBadge, ToolRow, EmptyState, StatStrip. |
| Universal drop | `../src/ui/components/UniversalDrop.tsx` | Drop target, file picker, folder picker, clipboard paste, kind detection, tool recommendation through in-memory handoff. |
| Home | `../src/ui/pages/Home.tsx` | Exact research order: header strip, editorial hero, universal drop, stats (546 / 13 / 0), category chips, 12 quick actions, recent files with thumbnails, your tools / favorites, most used 16, browse map with `/art/cover-<category>.webp`, category showcases, privacy band, footer. No sponsor section. |
| Category | `../src/ui/pages/Category.tsx` | Header with folder art, Featured cards, Popular links, searchable directory, sorts Recommended / Popular / Recently used / A–Z, input-kind chips, favorite stars, reserved-folder state for Career. |
| Tool workspace | `../src/ui/pages/ToolWorkspace.tsx` | Breadcrumb, Related, favorite, Local badge, options panel driven by `ToolSpec.options` (all ten option types plus `showWhen`), live preview by `PreviewKind`, output with copy and export menu, progress bar / Cancel, dual text and file input, batch and folder input, paste, status footer, how-to and FAQ `<details>`. Calls `runTool` from `src/core/runner.ts`; no tool logic is implemented in the UI. Custom surfaces come from `getSurface(spec.impl)`, otherwise `GenericToolSurface`. |
| Saved / info | `../src/ui/pages/InfoPages.tsx` | Favorites, Recent tools and files, Settings (theme, remember files, keep copies off, sidebar, clear history, storage estimate, erase all with confirm), Privacy, Contact, Shortcuts page and dialog. |
| Bridge | `../src/ui/lib/bridge.ts` | Dynamic imports with local fallbacks for registry, storage, search, i18n and shortcuts. Registers optional feature surfaces from the generated `surface-manifest.generated.ts` through `import.meta.glob`. Wrappers keep all storage calls async and safe. |
| Context/helpers | `../src/ui/lib/context.tsx`, `format.ts`, `recommend.ts`, `screenshots.mjs`, `interaction-check.mjs`, `tsconfig.check.json` | App context, formatting, file-kind detection and tool recommendation, evidence scripts, isolated typecheck config. |
| Styles | `../src/styles/tokens.css`, `base.css`, `shell.css`, `home.css`, `category.css`, `workspace.css`, `pages.css`, `index.css` | One palette, one button pair, one card family, one radius scale. Fonts come from `@fontsource-variable/dm-sans`, `fraunces` and `jetbrains-mono`; no CDN. |

### Token table

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--frame` | `#E8E6E1` | `#121110` | App frame |
| `--card` | `#FCFBF8` | `#1C1B19` | Cards and panes |
| `--card-2` | `#F5F3EE` | `#242320` | Secondary panes |
| `--inset` | `#EFEBE3` | `#2A2825` | Inputs, tabs, chips |
| `--ink` | `#1D1C1A` | `#EEEBE4` | Primary text |
| `--ink-2` | `#5E5B55` | `#AFAAA0` | Secondary text |
| `--ink-3` | `#625E57` | `#9A958C` | Micro labels, adjusted from the research value for AA |
| `--rule` / `--rule-2` | `rgba(29,28,26,.10/.16)` | `rgba(238,235,228,.09/.16)` | Translucent hairlines |
| `--accent` | `#FF5A1F` | `#FF5A1F` | Signal fills and marks |
| `--accent-ink` | `#A5360B` | `#FF8A5B` | Accent text, darkened in light theme for AA |
| `--local` | `#2E8F96` | `#62C1C6` | Local status, progress |
| `--success` | `#23885A` | `#4CC08A` | Done state |
| `--danger` / `--danger-ink` | `#D23F2A` / `#A32E1E` | `#F07563` / `#F07563` | Error state |
| `--r-card` / `--r-box` / `--r-pill` / `--r-key` | `22 / 14 / 999 / 7 px` | same | One radius scale |
| `--shadow-1/2/lift` | warm brown `rgba(60,48,30,…)` | black `rgba(0,0,0,…)` | One shadow family |
| `--ease` / `--ease-enter` | `cubic-bezier(.2,.8,.2,1)` / `cubic-bezier(.23,1,.32,1)` | same | Hover and entrance |

Tinted category cards keep light tint and dark text in both themes. Hover lifts 2px, press steps down, folder covers tilt on card hover. No scroll reveals, no carousels, no violet in the palette. Reduced motion turns off animation and smooth scroll.

### Interaction and integration notes

- Shortcuts are installed once through `installGlobalShortcuts`; the bridge supplies a local fallback if the module is absent. `/`, `⌘K`, `⌘O`, `⌘V`, `⌘↵`, `⇧?`, Escape and arrow-key palette flow were exercised in Chrome.
- Theme is a real preference, persisted through core storage, with system follow and `theme-color` updates. Locale comes from the URL prefix; Arabic switches `dir="rtl"`.
- Files dropped anywhere are collected (including folder entries where the browser exposes them), detected, and handed to a recommended tool in memory. File contents are never written to local storage by the UI.
- Artwork uses absolute `/art/cover-<category>.webp` URLs, so deep `/tools/<slug>/` paths resolve correctly. Missing images hide themselves rather than breaking a card.
- The bridge registers custom feature surfaces before the first tool render once the generated manifest exists.

## Verification

- `npx tsc -p src/ui/tsconfig.check.json --pretty false` — clean. The full project typecheck was not run, per instruction to leave integration to the lead; another agent had an in-progress syntax error outside this scope at check time.
- Playwright with the locally installed Chrome (bundled Chromium for Playwright 1.65 is not present). Scripts: `../src/ui/screenshots.mjs` and `../src/ui/interaction-check.mjs`. Dev server started with `npx vite --host 127.0.0.1 --port 5180`.
- 12 screenshots, no page errors or console errors. axe-core WCAG 2 A/AA scan: zero violations on Home, Images, JSON Studio and Settings in both light and dark themes.
- Interaction checks: palette search returned 26 results and opened `/tools/json-studio`; category filter reduced 99 rows to 3; A–Z sorting and input-kind chips worked; starring persisted across reload; locale picker navigated to `/ar/images` with `dir="rtl"`; mobile drawer opened and navigated.
- Runner error state was verified end-to-end. It reports the honest recovery message because `src/core/impl-manifest.generated.ts` is still a placeholder before integration.

### Screenshots

| View | 1440×900 | 1024×768 | 768×1024 | 390×844 |
| --- | --- | --- | --- | --- |
| Home | [home-1440.png](../src/ui/screenshots/home-1440.png) | [home-1024.png](../src/ui/screenshots/home-1024.png) | [home-768.png](../src/ui/screenshots/home-768.png) | [home-390.png](../src/ui/screenshots/home-390.png) |
| Category (Images) | [category-1440.png](../src/ui/screenshots/category-1440.png) | [category-1024.png](../src/ui/screenshots/category-1024.png) | [category-768.png](../src/ui/screenshots/category-768.png) | [category-390.png](../src/ui/screenshots/category-390.png) |
| Tool (JSON Studio) | [tool-1440.png](../src/ui/screenshots/tool-1440.png) | [tool-1024.png](../src/ui/screenshots/tool-1024.png) | [tool-768.png](../src/ui/screenshots/tool-768.png) | [tool-390.png](../src/ui/screenshots/tool-390.png) |

Extra evidence: [tool-dark-1440.png](../src/ui/screenshots/tool-dark-1440.png), [category-mobile-drawer-390.png](../src/ui/screenshots/category-mobile-drawer-390.png).

## Gaps

1. Tool results could not be produced in this dev check: `src/core/impl-manifest.generated.ts` is a placeholder until the lead runs `npm run generate:impls`. The UI handles that state with a clear error and Try again.
2. Custom surfaces are wired through `import.meta.glob("../../core/surface-manifest.generated.ts")`. The manifest does not exist yet; generation at integration will activate photo-editor, image-compare, image-compress and webcam-photo surfaces without a UI change.
3. Full build and end-to-end suite were deliberately not run. Integration must regenerate manifests, then run `npm run build` and `npm run verify`.
4. The export menu downloads the returned blobs and text in the requested extension; it does not synthesise new formats that a tool did not return.
5. Preview renderers cover every `PreviewKind`; rich interactive tool canvases are delegated to feature surfaces.
6. Security / camera / microphone / screen tools show the input affordance and permission-gated flow in the shell; the actual capture logic belongs to feature modules.
7. The 546 / 13 / 0 statistics are the research facts, intentionally fixed rather than derived from the current catalog length.
