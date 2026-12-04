# Baseline before P0 changes

## Source

- Commit `11b2b42` on branch `ui-redesign`.
- Copied to `/tmp/kit-baseline` before any worker edit. The copy has no source changes.

## Results

| Check | Command | Result |
| --- | --- | --- |
| Build | `npm run build` | Passes. Vite 8.4.1, 3,145 modules. |
| End-to-end | `npm run test:e2e` | 643 passed, 0 failed, 0 skipped, 5.4 min, 4 workers. |

Earlier, on the same commit and before any edit:

- `npm run check:catalog`: 546 tools, 117 impl ids, 430 aliases, 0 warnings.
- `npm run typecheck`: passes.
- `npm run test`: 150 tests in 19 files, all pass.

## Build warnings

Vite reports chunks larger than 900 kB after minification. Largest chunks:

- `entry-BrSw1HgR.js`: 3,034.44 kB. The log does not show the gzip size.
- `pdf.worker.min-CIqJB0yW.mjs`: 1,271.91 kB.
- `qr-D4SExjrd.js`: 927.00 kB (gzip 255.01 kB).
- `index-Cl74Omy4.js`: 567.54 kB (gzip 148.54 kB).

Handled in P1 and P4 (split or lazy-load the large chunks).

## Test counts

- Playwright: 643 tests. `README.md` says 639 (fix in P7).
- Vitest: 150 tests. `README.md` says 142 (fix in P7).

## Notes

- No test failed, skipped, or flaked in this run.
- The JSON results file is `/tmp/qa-playwright-results.json`. It is not committed.
