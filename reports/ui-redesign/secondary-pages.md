# Secondary pages audit (P5-A)

Scope: privacy, settings, favorites, recent, contact, shortcuts. No about page exists in the router (src/core/routes.ts). Unknown URLs render Home. No not-found view exists in this build (P5-B lane, decision 26).

Audit basis: baseline build of HEAD 374118e plus P3 files, screenshots at 390x844 and 1440x900, locales en and ar, plus axe-core 4.14.1 (WCAG 2 A/AA tags). Baseline shots: /tmp/p5a-shots/base/. Round 1 final shots: /tmp/p5a-shots/final/. Round 2 tab bar shots: /tmp/p5a-shots/round2/. Line numbers in the findings table refer to the baseline files.

## Findings

| ID | Page | file:line (baseline) | What the user sees | Fix | Status |
|---|---|---|---|---|---|
| F01 | Settings | src/ui/pages/InfoPages.tsx:162-170, 118-123 | "Keep file copies locally" toggle and "Drop file copies" action. Both imply stored file bodies. | Removed toggle, action, handler. Preference removed from types.ts. | Fixed (round 1) |
| F02 | Favorites, Recent | InfoPages.tsx:22-33, 66, 75, 78-80; Home.tsx:30-41, 113, 116 | "Reopen" button and "Saved copy" label. Reopen needed stored bodies. | Removed Reopen, "Saved copy" label, handler, and home.reopen key. | Fixed (round 1) |
| F03 | Privacy | InfoPages.tsx:281, 343-344 | Card 04 and the stored list say file copies are kept if enabled. | Rewritten: "File contents are never stored." | Fixed (round 1) |
| F04 | Contact | InfoPages.tsx:362-370 | Lede joins a translated sentence with an English sentence. Cards and button are English in all non-en locales. | Two translated keys in the lede. Cards and button use keys. | Fixed (round 1) |
| F05 | Privacy | InfoPages.tsx:277-282, 287-300, 317-339 | Headings, card text, status pill, badges, capability header were English in non-en locales. Capability detail strings were English. | All UI text uses keys. Round 2: 10 capability detail strings use keys (p5a.cap.*). The 10 API names stay English. | Fixed (round 2). 70 non-English drafts need native review. |
| F06 | Settings | InfoPages.tsx:141-197 | Toggle labels, Clear history, Erase, dialog buttons, notices, "saved" count, "Not reported" were English in non-en locales. | Keys. Existing keys reused for row labels. | Fixed (round 1) |
| F07 | Shortcuts | InfoPages.tsx:378-396 | Nine shortcut labels were English in all non-en locales. | Nine sc.* keys. | Fixed (round 1) |
| F08 | Favorites, Recent | InfoPages.tsx:38-40, 56-59, 66 | "Workspace" eyebrow, lede, empty-state title and hint, "Find a tool" were English in non-en locales. | Keys. | Fixed (round 1) |
| F09 | Contact, Settings | InfoPages.tsx:133-137, 352-374 | No art on these pages. | /art/contact.webp and /art/settings.webp added in the hero, with alt text and width 1152 height 864. | Fixed (round 1) |
| F10 | Privacy | InfoPages.tsx:300-302 | Art image had no width or height. Layout could shift on load. | width 1152 height 864 added. | Fixed (round 1) |
| F11 | Favorites, Recent, Settings, Privacy, Contact, Shortcuts at 390 px | src/ui/components/Shell.tsx:179-182 (class search-pill) | Icon-only top bar search button had no accessible name. Axe: button-name, critical, on all six pages at 390 px. | Round 2: aria-label added. Round 3: label and visible shortcut use the Command glyph on Apple platforms and "Ctrl K" elsewhere. The aria-label equals the visible text. | Fixed (round 2, round 3 platform label) |
| F12 | Favorites, Settings, Recent at 390 px | src/styles/shell.css (fixed bottom tab bar) | Fixed tab bar covers content until the page is scrolled. Recent at scroll 0 shows "Find a tool" under the bar. | Round 2: one token --tab-dock-h (60px). Offset, page clearance (--tab-dock-space, includes env(safe-area-inset-bottom)), and toast offset derive from it. All six pages clear the bar after scroll to end. | Fixed (round 2). Unscrolled overlap by a fixed bar is expected. |

## Round 3 changes (orchestrator review)

1. Docs host naming (fix 1, D-P5A-3): README.md:11, PRODUCT.md:32, CONTRIBUTING.md:9, .github/pull_request_template.md:10 name static.cloudflareinsights.com (script) and cloudflareinsights.com (beacon). The wording is conditional: index.html has no analytics tag. The CSP allows both hosts, and the loader is added by the hosting layer outside this repo. Each sentence states this.
2. In-app copy (fix 2, D-P5A-3):
   - src/ui/pages/Home.tsx:208: "No tracking" removed from the privacy band list.
   - src/core/i18n.ts home.noAccountNoUpload, all 8 locales: en "No account, no upload" (was "No upload · No account · No tracking"). Drafts in the other 7 locales.
   - index.html:9 meta description: "Your files stay on your device." (was "Nothing leaves your device.").
   - README.md:7: "Your files stay on your device."
   - src/ui/pages/InfoPages.tsx:~270: new paragraph under the privacy lede, key p5a.privacyAnalytics, 8 locales. Text (en): "This site uses Cloudflare Web Analytics to count page views. Your files never leave your device."
   - scripts/validate-catalog.mjs:552 and src/core/registry.ts:62 (ogImage default subtitle): "Nothing leaves your device." changed to "Your files stay on your device." in both files, kept identical. check:catalog passes. These two files and scripts/generate-routes.mjs are outside the owned list; edited on the round 3 instruction.
   - scripts/generate-routes.mjs:27 (privacy meta description): "no trackers" removed. New text: "No uploads, no account, and no cloud processing."
3. Not-found view and generate-routes asset paths: not changed (P5-B lane, D-P5A-4). tests/e2e/a11y-extended.spec.ts:145 keeps test.fail(true, "P5 adds the not-found view").
4. Breakpoint (D-P5A-6): src/styles/shell.css:287-288 changed from max-width 900px to 899px for the block that holds the bottom tab bar, the drawer rules, and the rail hide. The 720 px and 620 px blocks are unchanged. Effect: at exactly 900 px the rail shows and the bottom tab bar is hidden (desktop layout).
5. Recent list and clear (D-P5A-7, storage):
   - src/core/storage.ts getRecentFiles: when the recents key holds an array, only the rows named in that array are listed. The scan of every file row runs only when the key was never written. An orphan row is never listed.
   - src/core/storage.ts clearRecentFiles: stops at the first failed delete, writes recents to the rows that remain, and returns false. Without IndexedDB, writes reach only the memory mirror. That case is not a failure, and the function returns true.
   - Erase all (eraseAllLocalData) clears every store, including files. Preview thumbnails are fields of files records, so they are removed.
   - Tests: tests/core/file-body-migration.test.ts, describe "recent files: a failed delete keeps the list and the store in step" (2 tests).
6. Docs thumbnail exception (D-P5A-1): "except small preview thumbnails" added to all four docs that state the file rule.
7. Shortcut label (D-P5A-5): the command palette has no platform detector. Round 2 notes assumed one existed. Round 3 adds one function, searchShortcut(), in src/ui/components/Shell.tsx (navigator.platform). It is the only detector in the tree.
8. ToolWorkspace.tsx: not edited.
9. Report corrections: file-body-migration.test.ts has 9 tests (7 at round 2, plus 2 at round 3). privacy-storage.spec.ts has 3 tests. P5-A block has 73 keys per locale (61 + 11 + 1), 584 entries. Round 2 added 11 keys, not 12.

## Grep for false claims (fix 2d)

Pattern (case-insensitive): tracking, tracker, leaves your device, nothing leaves, no analytics, no telemetry, third-party runtime, external asset, plus non-English equivalents. Reports directory excluded.

Fixed:
- index.html:9, README.md:7, README.md:11, PRODUCT.md:32, CONTRIBUTING.md:9, .github/pull_request_template.md:10.
- src/ui/pages/Home.tsx:208; src/core/i18n.ts home.noAccountNoUpload (8 locales).
- scripts/generate-routes.mjs:27 ("no trackers"); scripts/validate-catalog.mjs:552 and src/core/registry.ts:62 (ogImage default).

Not claims, left unchanged:
- src/core/registry.ts:392 and src/features/developer/helpers/shared.ts:871, 878: URL Cleaner tool text and logic (tracking parameters are removed from links).
- src/features/developer/helpers/shared.ts:155: git command help ("upstream tracking").
- Research reports under reports/ (historical; not shipped).

## Changed files

Paths relative to the repo root. Patch: /tmp/p5a-final.patch. 21 files: 17 modified, 3 new tests, and this report (new).

Modified:
- .github/pull_request_template.md (round 1 and round 3 docs)
- CONTRIBUTING.md, PRODUCT.md, README.md (round 1 and round 3 docs)
- index.html (round 3 meta description)
- scripts/generate-routes.mjs (round 3, privacy meta description; outside owned list)
- scripts/validate-catalog.mjs, src/core/registry.ts (round 3, ogImage default; outside owned list)
- src/core/i18n.ts (keys, see i18n)
- src/core/storage.ts (round 1 migration, round 2 boolean writes, round 3 recents and clear)
- src/core/types.ts (round 1, keepFileCopies removed)
- src/styles/shell.css (round 2 tab bar tokens, round 3 breakpoint 899px)
- src/ui/components/Shell.tsx (round 2 aria-label, round 3 platform label)
- src/ui/lib/bridge.ts (round 2, dead dropFileCopies removed)
- src/ui/pages/Home.tsx (round 1 Reopen removal, round 3 privacy band list)
- src/ui/pages/InfoPages.tsx (rounds 1 to 3)
- tests/core/core.test.ts (round 2, keepFileCopies removed)

New:
- tests/core/file-body-migration.test.ts: 9 tests (migration, failed writes, recents clear and list)
- tests/e2e/privacy-storage.spec.ts: 3 tests
- tests/e2e/secondary-a11y.spec.ts: 26 tests (24 axe, 2 search label)
- reports/ui-redesign/secondary-pages.md (this file)

Not changed in the patch: playwright.config.ts, tests/e2e/privacy.spec.ts, interactions.spec.ts, shell-keyboard.spec.ts, no-network.spec.ts, runner.spec.ts, a11y.spec.ts, a11y-extended.spec.ts. The port is 4173 in all of them. Test runs used port 4188 through temporary edits that were reverted.

## i18n

- Round 1: 61 keys per locale. Round 2: 11 keys per locale (p5a.cap.* x10, p5a.contact.note). Round 3: 1 key per locale (p5a.privacyAnalytics). Changed existing key: home.noAccountNoUpload (8 locales). P5-A block: 73 keys per locale, 584 entries.
- Removed per locale in round 1: home.reopen, pages.settingsKeepCopies, pages.settingsKeepCopiesHelp.
- Non-English values are drafts. Native review needed: 70 capability detail strings (10 x 7), 7 contact note strings, 7 privacy analytics strings, 7 home.noAccountNoUpload strings, and the round 1 drafts.

## Migration evidence

- Unit (tests/core/file-body-migration.test.ts): strip bodies and keep metadata; clear pdfBlobs and legacy key; run-once guard; addRecentFile metadata only; failed pdfBlobs clear, failed body put, and failed read leave the flag unset; clearRecentFiles stops at a failed delete; empty recents lists no orphan row.
- E2E Home-only boot (tests/e2e/privacy-storage.spec.ts, "Home alone runs the migration on boot"): PASS. No change to src/main.tsx or src/ui/App.tsx was needed.
- Seed page note: the seed loads /art/favicon.svg. The former /favicon.svg path does not exist in public/, so the SPA fallback booted the app on the seed page and migrated an empty store (a test race, found in round 2). Fixed in the test.

## Axe results (WCAG 2 A/AA)

- Round 1: 1440x900 all six pages zero violations. 390x844 one violation each (F11).
- Round 2 and round 3 (tests/e2e/secondary-a11y.spec.ts, 24 axe tests): 1440 and 390, en and ar, six pages each. Zero violations.
- tests/e2e/a11y.spec.ts (8 tests): pass.

## Gates (round 3 final; runs on port 4188, final tree on 4173)

- npm run check:catalog: exit 0. 546 tools, 117 impl ids, 430 aliases, 0 warnings.
- npm run typecheck: exit 0.
- npx vitest run: exit 0. 21 files, 168 tests passed.
- npm run build: exit 0. 4528 static pages.
- npx playwright test privacy.spec.ts privacy-storage.spec.ts a11y.spec.ts secondary-a11y.spec.ts: 43 passed (6 + 3 + 8 + 26), 0 failed, 0 flaky.
- npx playwright test privacy-storage.spec.ts --repeat-each=4 --workers=1: 12 passed.
- Search label, 1440x900 (probe, same assertions as the spec):
  - Default platform (navigator.platform "MacIntel"): visible "Search tools, categories, pages… ⌘K"; aria-label "Search tools, categories, pages… ⌘K". Equal.
  - navigator.platform "Win32": visible "Search tools, categories, pages… Ctrl K"; aria-label identical. Equal.
- tests/e2e/a11y-extended.spec.ts:145 test.fail marker present.

## Open items

1. Native review of all non-English drafts (see i18n).
2. Owner decision: thumbnails stored as metadata (PRODUCT.md "optional thumbnails"). Docs now say "except small preview thumbnails".
3. Shortcuts page rows (InfoPages.tsx:365-373) show the Command glyph on all platforms. D-P5A-5 applies to the top bar only. Follow-up: same platform rule for these rows.
4. Home privacy band labels (Home.tsx:208) are hard-coded English in all locales. Follow-up: move to keys.
5. Analytics host: the repo has no analytics tag. Confirm the host enables Cloudflare Web Analytics, or remove the docs sentence.
6. Out of scope: not-found view and absolute asset paths (P5-B, decision 26). Unknown URLs still render Home.
7. pdfBlobs is cleared by the migration. No code writes to it in this version.
8. Recent at 390 px, unscrolled: the bottom button sits behind the fixed tab bar until the user scrolls. Normal for a fixed bar. No change made.

## Integration update (P5 merge)

This section records the state after the P5 merge (base 0e18fba, P4 HEAD f6b285b, round 2c). The round notes above keep the earlier state. Where they differ, this section applies.

- Residue `lk:paste-now` and `lk:open-file`: P4 removed them. The merged tree has 0 hits (D-INT-31). Round 2c still had them.
- `tests/e2e/a11y-extended.spec.ts` has no `test.fail` marker (D-P5B-3, D-INT-30). The lines that say the marker is present (lines 35 and 118) are out of date.
- Breakpoint: `src/styles/shell.css` uses `max-width: 900px`, inclusive (D-P5A-14). The lines that say 899px (lines 36 and 74) are out of date.
- Shortcut rows and the top bar show the platform modifier (D-P5A-5, D-P5A-10a). Open item 3 is closed.
- Home privacy band labels use i18n keys (D-P5A-10b). Open item 4 is closed.
- The not-found view and absolute asset paths are in P5 (D-P5B-2, D-P5B-9). Open item 6 is closed.
- Still open: item 1 (native review of drafts) and item 5 (Cloudflare Web Analytics check, D-P5A-13).
- Known limit for P7: a failed or blocked IndexedDB open stays cached for the page session (D-INT-37).
- Gates on the merged tree (D-INT-32): check:catalog exit 0 (546 tools, 0 warnings). Typecheck exit 0. Vitest 36 files and 295 tests passed. Build exit 0 (4528 pages).
