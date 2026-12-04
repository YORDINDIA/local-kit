# Text, Data and Developer implementation report

Owner: `text-data-dev` (task-4). All paths are relative to the workspace root.

## Summary

- Research scope: Text 68 + Data 38 + Developer 134 = **240 tool listings**.
- Catalog (`src/core/registry.ts`, `reports/impl-map.md`) resolves those listings to **43 impl ids** in the three families. **31 of those impl ids are owned by this agent**; the other 12 are owned by `images-design` and `pdf-files-security` by lead ruling.
- Files written:
  - `src/features/data/*.ts` — 38 thin default-export wrappers.
  - `src/features/text/*.ts` — 61 thin default-export wrappers.
  - `src/features/developer/*.ts` — 74 thin default-export wrappers.
  - 3 shared logic modules under each family's `helpers/` directory (excluded from the impl manifest).
  - 10 `*.surface.tsx` custom surfaces plus one shared React module.
  - 4 Vitest files in `tests/features/text-data-dev/`.
- Manifest generation (`node scripts/generate-impl-manifest.mjs`) reports **449 impl loaders, 0 duplicate ids**, and registers all 173 of my modules and 10 of my surfaces. I ran it with `CORE_MANIFEST_OUT` pointed at a temporary folder inside my scope so I did not write `src/core`.
- `node scripts/validate-catalog.mjs` passes; the only 4 warnings are modules owned by `pdf-files-security` that were still being written.
- Typecheck: all my source, surfaces and tests pass a targeted strict `tsc --noEmit --jsx react-jsx` run.
- Tests: **63/63 pass** (`npx vitest run tests/features/text-data-dev/`).

## Design

Each impl id has one pure `.ts` module that default-exports a `ToolImplementation`. The module is a thin wrapper around a shared dispatcher in `helpers/shared.ts`. There is no top-level DOM access in any `.ts` file. DOM use inside `browser-info` and the playground surfaces is guarded by `typeof` checks and lives in `.tsx` surfaces where needed.

Every dispatcher function:

- throws when `context.signal` is already aborted and re-checks in loops (`tick`);
- calls `context.onProgress` on work over 200 items;
- throws specific messages for invalid input (for example `Invalid hex: use pairs of hexadecimal digits.`, `A second text is required.`, `Invalid JSON at line 4, column 3: ...`);
- returns transformed data, never a verbatim echo of the input for a transform tool.

Catalog aliases pass preset keys (`mode`, `view`, `op`, `kind`, `case`, `style`, `focus`, `target`, `language`, `kind`). Each canonical impl resolves these keys to the correct shared tool function before running. Ambiguous presets are disambiguated by input shape: `{"view":"sql"}`, `{"view":"sort"}` and `{"view":"validate"}` route to the JSON tool for JSON input and the CSV tool otherwise.

## Tool-by-tool coverage

### Owned by this agent (31 canonical impl ids)

| Impl id | Tools resolved to it |
| --- | --- |
| `csv-studio` | csv-studio, csv-analyzer, csv-cleaner, csv-chart, csv-duplicates, csv-missing, csv-split-column, csv-merge-columns, csv-sort-filter, csv-to-json, json-to-csv, tsv-to-csv, csv-to-tsv, csv-delimiter-converter, csv-validator, csv-formatter, csv-to-sql, json-to-sql, csv-to-sql alias, json-to-sql alias |
| `json-studio` | json-studio, json-formatter, json-validator, json-viewer, json-schema, json-diff, yaml-json, json-minifier, json-sort-keys, json-flatten, json-unflatten, json-escape, json-unescape, json-path, json-to-typescript |
| `statistics-calculator` | statistics-calculator, standard-deviation, percentile-calculator, average-calculator, weighted-average |
| `mock-data-generator` | mock-data-generator, mock-csv, mock-json |
| `text-analyzer` | text-analyzer, word-counter, character-counter, reading-time, duplicate-word-finder, repeated-phrase-finder, sentence-counter, paragraph-counter, line-counter, social-character-counter |
| `text-cleaner` | text-cleaner, remove-duplicate-lines, sort-lines, reverse-lines, remove-empty-lines, line-numbers, shuffle-lines, trim-whitespace, remove-extra-spaces |
| `case-converter` | case-converter, camel-case, pascal-case, snake-case, kebab-case, slug-generator, constant-case, dot-case, path-case, lowercase, uppercase, title-case, sentence-case |
| `extract-urls` | extract-urls, extract-emails, extract-hashtags, extract-mentions, markdown-link-extractor, extract-numbers, extract-phone-numbers |
| `markdown-editor` | markdown-editor, markdown-preview, markdown-to-html, html-to-markdown, markdown-toc, markdown-formatter |
| `fancy-text-generator` | fancy-text-generator, bold-text-generator, italic-text-generator, cursive-text-generator, strikethrough-text, upside-down-text, small-caps-text, bubble-text, fancy-to-plain-text |
| `diff-checker` | diff-checker, text-diff, markdown-diff |
| `find-replace` | find-replace |
| `lorem-ipsum` | lorem-ipsum |
| `hex-encoder` | hex-encoder, hex-decoder, binary-converter, ascii-converter, octal-converter, unicode-converter, code-point-converter, base32-encoder, rot13, morse-code, unicode-inspector, ascii-table, whitespace-visualizer |
| `html-entities` | html-entities, html-decode, strip-html-tags, smart-quotes |
| `html-formatter` | html-formatter, html-minifier, css-formatter, css-minifier |
| `html-playground` | html-playground, css-playground, javascript-playground |
| `base64` | base64, base64-decode |
| `url-parser` | url-parser, url-cleaner, url-encoder, url-decoder, utm-cleaner, query-string-builder, query-string-parser, utm-builder |
| `timestamp-converter` | timestamp-converter, unix-timestamp |
| `timezone-converter` | timezone-converter |
| `sql-formatter` | sql-formatter, sql-minifier, sql-insert-generator, sql-in-clause |
| `yaml-formatter` | yaml-formatter |
| `xml-formatter` | xml-formatter, xml-validator |
| `cron-helper` | cron-helper |
| `http-status` | http-status, mime-lookup, http-headers-reference, git-commands, semver-calculator, semver-parser, github-url-parser |
| `user-agent` | user-agent, browser-info, keyboard-tester |
| `http-client` | http-client, curl-converter, curl-generator, fetch-generator, axios-generator, httpie-generator |
| `gitignore-generator` | gitignore-generator, conventional-commit, git-branch-name |
| `regex-tester` | regex-tester, regex-library, regex-escape, regex-splitter, regex-match-extractor |
| `subnet-calculator` | subnet-calculator, cidr-splitter, ip-range-to-cidr, ipv6-calculator, ip-converter, chmod-calculator |

Extra wrapper files also exist for the canonical research slugs that catalog does not use (for example `json-formatter.ts`, `sort-lines.ts`, `morse-code.ts`). They re-export the same shared implementations, so every research slug still resolves if a spec references it directly.

### Owned by other agents, referenced from my sections

| Impl id | Owner | Tools in these sections |
| --- | --- | --- |
| `code-to-image` | images-design | code-to-image, og-image-maker |
| `color-tools` | images-design | color-tools |
| `contrast-checker` | images-design | contrast-checker |
| `px-to-rem` | images-design | clamp-generator, px-to-rem, viewport-calculator, grid-calculator, golden-ratio, number-base-converter |
| `favicon-generator` | images-design | favicon-generator, app-icon-generator, sprite-sheet-generator, placeholder-image, image-to-base64 |
| `image-to-ascii` | images-design | image-to-ascii |
| `hash-generator` | pdf-files-security | hash-generator, file-hash |
| `uuid-generator` | pdf-files-security | uuid-generator, nanoid-generator |
| `password-generator` | pdf-files-security | random-string, secret-generator |
| `jwt-decoder` | pdf-files-security | jwt-decoder, jwt-generator |
| `totp-generator` | pdf-files-security | totp-generator |
| `key-pair-generator` | pdf-files-security | key-pair-generator, ssh-key-generator, rsa-key-generator |
| `encrypt-text` | pdf-files-security | encrypt-text, decrypt-text |
| `text-redactor` | pdf-files-security | text-redactor |
| `text-to-pdf` | pdf-files-security | pdf-to-text, text-to-pdf, markdown-to-pdf, html-to-pdf |
| `file-inspector` | pdf-files-security | hex-viewer |

I removed my initial `jwt-decoder.ts` and `text-redactor.ts` wrappers after catalog published its owner map, so there are no duplicate basenames.

## Custom surfaces

`src/features/text/helpers/surfaces.tsx` exports reusable React surfaces. Thin re-exports are placed at:

- `markdown-editor.surface.tsx` — editable Markdown with live sanitized preview.
- `text-diff.surface.tsx` and `developer/diff-checker.surface.tsx` — second-text editor, change counts, coloured diff.
- `data/csv-studio.surface.tsx` — live row filter and table.
- `data/csv-chart.surface.tsx` — chart-type selector and SVG preview.
- `data/json-studio.surface.tsx` — editable JSON with formatted output.
- `developer/regex-tester.surface.tsx` — pattern, flags, match list with capture groups.
- `developer/html-playground.surface.tsx`, `css-playground.surface.tsx`, `javascript-playground.surface.tsx` — code editor plus sandboxed iframe preview.

All surfaces use only the `FeatureSurfaceProps` contract; they do not import app internals.

## Tests

`tests/features/text-data-dev/`:

- `text.test.ts` (10) — sorting, extraction, case aliases, counts, zero reading time for empty input, find/replace (plain and regex), diff, sanitized Markdown, TOC anchors, fancy round-trip, cancellation.
- `data.test.ts` (10) — quoted commas/newlines via PapaParse, CSV↔JSON, JSON error line/column, JSONPath wildcard and numeric filter, flatten/unflatten, schema/TypeScript/diff, statistics, YAML both directions, escaped SQL, mock CSV, alias view disambiguation.
- `developer.test.ts` (11) — Base64/hex/Base32/ROT13/Morse round-trips, regex groups, JWT header/payload plus HMAC verify, semver, subnet, cron, URL tools, cURL/fetch generation, SQL/XML/HTML formatting, sandboxed playground, timestamps, Nano ID, HTTP/MIME/UA references.
- `aliases.test.ts` (32) — parses `reports/impl-map.md`, imports each of the 31 owned impl ids, runs **every alias with its catalog preset** and asserts a non-empty result. This is the cross-listing regression net.

Bugs found and fixed while testing: UTF-16 indexing in Unicode fancy-text mapping; signed 32-bit arithmetic in IPv4/CIDR calculations; JSONPath `[*]` tokenization and `$` root handling; Base32 padding; trailing punctuation in extracted URLs; JWT base64url padding.

## Known limits

- `http-client` generates request code and a request preview but **does not send network traffic**. The app keeps its no-network privacy invariant. Users run the generated `fetch` code where network access is allowed.
- Playground iframes use `sandbox="allow-scripts"` without `allow-same-origin`. They cannot read the app origin, open windows or navigate. User code inside the sandbox can still attempt its own network calls; the tool itself makes none.
- Markdown sanitization is a string allowlist/denylist (`marked` output, then removal of script/style/iframe/object/embed/link/meta/base/form/svg, event handlers and `javascript:`/`data:` URLs). DOMPurify needs a DOM and is not used in the worker. A DOM-based pass in the UI would be a stronger second layer.
- HTML-to-Markdown is a tag-level converter, not a full DOM tree walker; nested inline formatting is approximate.
- Fancy text uses mathematical alphabet ranges; plain-text recovery relies on NFKD plus a reverse table and works for the shipped styles, not for arbitrary Unicode fonts.
- `mock-json`/`mock-csv` value shapes are driven by field-name heuristics (`id`, `email`, `age`, `price`, dates, status, city, booleans); custom schemas are supported as a column list, not a full type DSL.
- Cron "next runs" uses minute/hour/day/month iteration with a 120,000-minute cap; it does not evaluate `day of week` against calendar weeks.
- `browser-info` in a worker exposes `navigator` data only; screen and viewport fields are `null` with an explanatory notice. `keyboard-tester` captures keys through its surface handoff, not from the worker.
- XML validation is a tag-stack well-formedness check, not a full DTD/schema validator.
- SQL identifier quoting follows the selected dialect, but generated inserts do not infer column types (all `CREATE TABLE` columns are `TEXT`).
- Large diffs are capped at 4 million line pairs; large CIDR splits at 4,096 subnets and range conversions at 256 blocks.
- `jwt-decoder` supports HMAC verification with a supplied secret. RS256/PS256/ES256/EdDSA payloads still decode; signature verification for those algorithms belongs to the security owner's signer.

## Not finished in this task

None of the 31 owned impl ids are incomplete. All 240 research listings are covered either by my modules or by the other agents' impl ids listed above. The only work outside my ownership is the four `pdf-files-security` modules still missing at validation time (`encrypt-text`, `exif-viewer`, `text-redactor`, `totp-generator`), which that agent owns.
