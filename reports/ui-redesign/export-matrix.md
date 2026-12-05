# Export matrix

Source: `scripts/generate-export-matrix.mjs` from four inputs: declared export pairs in `src/core/registry.ts`, the byte results in `tests/e2e/fixtures/export-expectations.json` (generic), `tests/e2e/fixtures/export-text-expectations.json` (text), and `tests/e2e/fixtures/export-surface-expectations.json` (surface), and the baseline in `reports/ui-redesign/export-baseline-p0.json`. Command: `node scripts/generate-export-matrix.mjs`. Do not edit by hand.

## Summary

- Registry declared pairs: 597 = generic 182 + text 217 + surface 198. Check: pass.
- Declared pairs by partition: generic 182 on 169 tools, text 217 on 202 tools, surface 198 on 173 tools.
- Hidden MP4: 10 on 10 tools (not declared): generic file 8, surface file 2.
- Byte status, all rows including hidden: ok 595, known-bad 0, blocked 4, skipped 8.
- HTML pairs declared: 9.

## Reconciliation with the approved matrix

- Baseline rows: generic 197, surface 43, html 1.
- Current state, declared pairs: keep 154, rebuild 3, change 2, hold 37, new relative to the baseline 401.
- Current state, removed: remove 35 (baseline pairs no longer declared, excluding hidden MP4).
- Current state, hidden MP4: rebuild (hidden) 8, hidden 2.
- D (declared pairs absent from the baseline matrix; baseline change targets count as present): 401 = new binary and html 23, new text 217 (non-surface), new surface 161 (149 of them text formats).

### A. Remove pairs still declared (4)

- `batch-images:png`
- `gif-frames:png`
- `pdf-images:png`
- `pdf-to-images:png`

### B. Keep tools now declared as zip (6)

- `batch-convert:zip`
- `batch-crop:zip`
- `batch-rename:zip`
- `batch-resize:zip`
- `batch-rotate:zip`
- `image-transform:zip`

### C. MP4 rebuild pairs now hidden (8)

- `mute-video:mp4`
- `video-compress:mp4`
- `video-converter:mp4`
- `video-crop:mp4`
- `video-resize:mp4`
- `video-rotate:mp4`
- `video-speed:mp4`
- `video-trim:mp4`

### D. Declared pairs new relative to the baseline (401)

- `audio-spectrogram:png`
- `audio-waveform:png`
- `batch-convert:zip`
- `batch-crop:zip`
- `batch-images:jpeg`
- `batch-images:webp`
- `batch-rename:zip`
- `batch-resize:zip`
- `batch-rotate:zip`
- `encrypt-file:enc`
- `gif-frames:zip`
- `gif-maker:gif`
- `image-to-ascii:html`
- `image-transform:zip`
- `pdf-images:zip`
- `pdf-page-numbers:pdf`
- `pdf-to-images:jpeg`
- `remove-metadata:jpeg`
- `remove-metadata:png`
- `video-frames:png`
- `video-frames:zip`
- `video-thumbnails:png`
- `video-to-gif:gif`
- `add-days:txt`
- `age-calculator:txt`
- `ascii-converter:txt`
- `ascii-table:txt`
- `aspect-ratio:txt`
- `audio-inspector:json`
- `audio-inspector:txt`
- `average-calculator:txt`
- `axios-generator:txt`
- `base32-encoder:txt`
- `base64:txt`
- `base64-decode:txt`
- `binary-converter:txt`
- `bmi-calculator:txt`
- `bold-text-generator:txt`
- `bubble-text:txt`
- `calorie-calculator:txt`
- `camel-case:txt`
- `caption-formatter:txt`
- `case-converter:txt`
- `character-counter:txt`
- `chmod-calculator:txt`
- `cidr-splitter:txt`
- `clamp-generator:txt`
- `code-point-converter:txt`
- `color-blindness-simulator:json`
- `color-blindness-simulator:txt`
- `color-tools:txt`
- `constant-case:txt`
- `contrast-checker:txt`
- `conventional-commit:txt`
- `countdown-timer:txt`
- `cron-helper:txt`
- `css-formatter:txt`
- `css-minifier:txt`
- `curl-converter:txt`
- `curl-generator:txt`
- `cursive-text-generator:txt`
- `date-difference:txt`
- `decrypt-file:txt`
- `decrypt-text:txt`
- `dice-roller:txt`
- `dot-case:txt`
- `dpi-calculator:txt`
- `duplicate-files:json`
- `duplicate-files:txt`
- `duplicate-word-finder:txt`
- `duration-calculator:txt`
- `encrypt-text:txt`
- `exif-remover:txt`
- `exif-viewer:txt`
- `extract-emails:txt`
- `extract-hashtags:txt`
- `extract-mentions:txt`
- `extract-numbers:txt`
- `extract-phone-numbers:txt`
- `extract-urls:txt`
- `fancy-text-generator:txt`
- `fancy-to-plain-text:txt`
- `fetch-generator:txt`
- `file-compare:json`
- `file-compare:txt`
- `file-hash:json`
- `file-hash:txt`
- `file-inspector:json`
- `file-size-analyzer:json`
- `file-size-analyzer:txt`
- `file-type-detector:json`
- `find-replace:txt`
- `folder-inspector:json`
- `font-inspector:txt`
- `font-pairing:txt`
- `git-branch-name:txt`
- `git-commands:txt`
- `github-url-parser:txt`
- `gitignore-generator:txt`
- `golden-ratio:txt`
- `grid-calculator:txt`
- `hash-generator:txt`
- `hashtag-formatter:txt`
- `hex-decoder:txt`
- `hex-encoder:txt`
- `hex-viewer:json`
- `hex-viewer:txt`
- `html-decode:txt`
- `html-entities:txt`
- `html-formatter:txt`
- `html-minifier:txt`
- `http-client:json`
- `http-headers-reference:txt`
- `http-status:txt`
- `httpie-generator:txt`
- `image-dimensions:json`
- `image-metadata:json`
- `image-to-ascii:txt`
- `image-to-base64:txt`
- `ip-converter:txt`
- `ip-range-to-cidr:txt`
- `ipv6-calculator:txt`
- `iso-8601-formatter:txt`
- `italic-text-generator:txt`
- `jwt-decoder:txt`
- `jwt-generator:txt`
- `jwt-inspect:txt`
- `kebab-case:txt`
- `line-break-formatter:txt`
- `line-counter:txt`
- `line-numbers:txt`
- `lorem-ipsum:txt`
- `lowercase:txt`
- `markdown-link-extractor:txt`
- `mime-lookup:txt`
- `mock-csv:csv`
- `mock-csv:json`
- `mock-data-generator:csv`
- `mock-data-generator:json`
- `mock-json:txt`
- `morse-code:txt`
- `nanoid-generator:txt`
- `number-base-converter:txt`
- `octal-converter:txt`
- `pace-calculator:txt`
- `palette-generator:txt`
- `paragraph-counter:txt`
- `pascal-case:txt`
- `path-case:txt`
- `pdf-attachments:json`
- `pdf-color-space:json`
- `pdf-compare:json`
- `pdf-compare:txt`
- `pdf-fonts:json`
- `pdf-inspector:json`
- `pdf-page-counter:json`
- `pdf-page-dimensions:json`
- `pdf-size-analyzer:json`
- `pdf-size-analyzer:txt`
- `pdf-structure:json`
- `pdf-to-text:txt`
- `pdf-version:json`
- `pdf-word-counter:txt`
- `percentile-calculator:csv`
- `percentile-calculator:json`
- `px-to-rem:txt`
- `query-string-builder:txt`
- `query-string-parser:txt`
- `random-color:txt`
- `random-name:txt`
- `random-number:txt`
- `random-picker:txt`
- `reading-time:txt`
- `relative-time:txt`
- `remove-duplicate-lines:txt`
- `remove-empty-lines:txt`
- `remove-extra-spaces:txt`
- `repeated-phrase-finder:txt`
- `resolution-calculator:txt`
- `reverse-lines:txt`
- `rot13:txt`
- `semver-calculator:txt`
- `semver-parser:txt`
- `sentence-case:txt`
- `sentence-counter:txt`
- `shuffle-lines:txt`
- `slug-generator:txt`
- `small-caps-text:txt`
- `smart-quotes:txt`
- `snake-case:txt`
- `social-character-counter:txt`
- `sort-lines:txt`
- `sql-formatter:txt`
- `sql-in-clause:txt`
- `sql-insert-generator:txt`
- `sql-minifier:txt`
- `standard-deviation:csv`
- `standard-deviation:json`
- `statistics-calculator:csv`
- `statistics-calculator:json`
- `strikethrough-text:txt`
- `strip-html-tags:txt`
- `subnet-calculator:txt`
- `svg-inspector:txt`
- `svg-optimizer:svg`
- `svg-tools:svg`
- `text-analyzer:txt`
- `text-cleaner:txt`
- `text-redactor:txt`
- `thread-splitter:txt`
- `time-calculator:txt`
- `timestamp-converter:txt`
- `timezone-converter:txt`
- `title-case:txt`
- `totp-generator:txt`
- `trim-whitespace:txt`
- `unicode-converter:txt`
- `unicode-inspector:txt`
- `unix-timestamp:txt`
- `uppercase:txt`
- `upside-down-text:txt`
- `url-cleaner:txt`
- `url-decoder:txt`
- `url-encoder:txt`
- `url-parser:txt`
- `utm-builder:txt`
- `utm-cleaner:txt`
- `uuid-generator:txt`
- `video-inspector:json`
- `video-inspector:txt`
- `viewport-calculator:txt`
- `week-number:txt`
- `weighted-average:txt`
- `whitespace-visualizer:txt`
- `word-counter:txt`
- `working-days:txt`
- `world-clock:txt`
- `xml-formatter:txt`
- `xml-validator:txt`
- `yaml-formatter:txt`
- `amount-in-words:txt`
- `area-converter:txt`
- `batch-compress:jpeg`
- `batch-compress:webp`
- `batch-compress:zip`
- `border-radius:txt`
- `break-even-calculator:txt`
- `browser-info:txt`
- `bytes-converter:txt`
- `cagr-calculator:txt`
- `commission-calculator:txt`
- `compound-interest:txt`
- `conversion-rate:txt`
- `cpc-calculator:txt`
- `cpm-calculator:txt`
- `css-blob-generator:txt`
- `css-button-generator:txt`
- `css-noise-generator:txt`
- `css-pattern-generator:txt`
- `css-playground:html`
- `css-shadow:txt`
- `csv-analyzer:csv`
- `csv-analyzer:json`
- `csv-chart:svg`
- `csv-cleaner:csv`
- `csv-cleaner:json`
- `csv-delimiter-converter:csv`
- `csv-delimiter-converter:json`
- `csv-duplicates:csv`
- `csv-duplicates:json`
- `csv-formatter:csv`
- `csv-formatter:json`
- `csv-merge-columns:csv`
- `csv-merge-columns:json`
- `csv-missing:csv`
- `csv-missing:json`
- `csv-sort-filter:csv`
- `csv-sort-filter:json`
- `csv-split-column:csv`
- `csv-split-column:json`
- `csv-studio:csv`
- `csv-studio:json`
- `csv-to-json:csv`
- `csv-to-json:json`
- `csv-to-sql:csv`
- `csv-to-sql:json`
- `csv-to-tsv:csv`
- `csv-to-tsv:json`
- `csv-validator:csv`
- `csv-validator:json`
- `ctr-calculator:txt`
- `diff-checker:txt`
- `discount-calculator:txt`
- `electricity-cost-calculator:txt`
- `emi-calculator:txt`
- `exponent-calculator:txt`
- `factorial-calculator:txt`
- `fraction-calculator:txt`
- `freelance-rate-calculator:txt`
- `fuel-cost-calculator:txt`
- `gcd-lcm:txt`
- `glassmorphism-generator:txt`
- `gradient-generator:txt`
- `html-playground:html`
- `html-to-markdown:md`
- `image-optimizer:webp`
- `inflation-calculator:txt`
- `javascript-playground:txt`
- `json-diff:txt`
- `json-escape:json`
- `json-flatten:json`
- `json-formatter:json`
- `json-minifier:json`
- `json-path:json`
- `json-schema:json`
- `json-sort-keys:json`
- `json-studio:json`
- `json-to-csv:csv`
- `json-to-csv:json`
- `json-to-sql:txt`
- `json-to-typescript:txt`
- `json-unescape:txt`
- `json-unflatten:json`
- `json-validator:json`
- `json-viewer:json`
- `key-pair-generator:txt`
- `keyboard-tester:json`
- `keyboard-tester:txt`
- `length-converter:txt`
- `loan-calculator:txt`
- `logarithm-calculator:txt`
- `markdown-diff:txt`
- `markdown-editor:html`
- `markdown-editor:md`
- `markdown-formatter:txt`
- `markdown-preview:html`
- `markdown-to-html:html`
- `markdown-toc:txt`
- `markup-calculator:txt`
- `metronome:wav`
- `modulo-calculator:txt`
- `mortgage-calculator:txt`
- `neo-brutalism-generator:txt`
- `neumorphism-generator:txt`
- `noise-generator:wav`
- `number-to-words:txt`
- `passphrase-generator:txt`
- `password-generator:txt`
- `percentage-calculator:txt`
- `percentage-change:txt`
- `pin-generator:txt`
- `prime-checker:txt`
- `profit-margin:txt`
- `proportion-calculator:txt`
- `qr-generator:svg`
- `qr-scanner:txt`
- `quadratic-solver:txt`
- `random-base64:txt`
- `random-hex:txt`
- `random-string:txt`
- `ratio-calculator:txt`
- `regex-escape:txt`
- `regex-library:txt`
- `regex-match-extractor:txt`
- `regex-splitter:txt`
- `regex-tester:txt`
- `responsive-font-calculator:txt`
- `revenue-calculator:txt`
- `roas-calculator:txt`
- `roi-calculator:txt`
- `roman-numerals:txt`
- `rsa-key-generator:txt`
- `rule-of-72:txt`
- `salary-calculator:txt`
- `savings-goal:txt`
- `scientific-calculator:txt`
- `secret-generator:txt`
- `simple-interest:txt`
- `sip-calculator:txt`
- `spacing-calculator:txt`
- `speed-converter:txt`
- `split-bill:txt`
- `ssh-key-generator:txt`
- `temperature-converter:txt`
- `text-diff:txt`
- `text-shadow-generator:txt`
- `tip-calculator:txt`
- `tone-generator:wav`
- `tsv-to-csv:csv`
- `tsv-to-csv:json`
- `type-scale:txt`
- `unit-converter:txt`
- `unit-price:txt`
- `user-agent:txt`
- `vat-calculator:txt`
- `vcard-qr:svg`
- `volume-converter:txt`
- `weight-converter:txt`
- `wifi-qr:svg`
- `yaml-json:json`
- `zip-browser:txt`

## Generic pairs

| Tool | Format | Input | Byte status | Baseline action | Current action |
|---|---|---|---|---|---|
| add-caption | png | file | ok (byte) | keep | keep |
| add-text-to-image | png | file | ok (byte) | keep | keep |
| app-icon-generator | png | file | ok (byte) | keep | keep |
| audio-converter | wav | file | ok (byte) | keep | keep |
| audio-fade | wav | file | ok (byte) | keep | keep |
| audio-joiner | wav | file | ok (byte) | keep | keep |
| audio-pitch | wav | file | ok (byte) | keep | keep |
| audio-spectrogram | png | file | ok (byte) | none (new) | new |
| audio-speed | wav | file | ok (byte) | keep | keep |
| audio-tempo | wav | file | ok (byte) | keep | keep |
| audio-trimmer | wav | file | ok (byte) | keep | keep |
| audio-volume | wav | file | ok (byte) | keep | keep |
| audio-waveform | png | file | ok (byte) | none (new) | new |
| avif-to-jpg | jpeg | file | ok (byte) | keep | keep |
| avif-to-png | png | file | ok (byte) | keep | keep |
| barcode-generator | png | text | ok (byte) | keep | keep |
| batch-convert | zip | files | ok (byte) | none (new) | new |
| batch-crop | png | files | ok (byte) | keep | keep |
| batch-crop | zip | files | ok (byte) | none (new) | new |
| batch-images | jpeg | folder | ok (byte) | none (new) | new |
| batch-images | png | folder | ok (byte) | remove | keep |
| batch-images | webp | folder | ok (byte) | none (new) | new |
| batch-rename | zip | file | ok (byte) | none (new) | new |
| batch-resize | png | files | ok (byte) | keep | keep |
| batch-resize | zip | files | ok (byte) | none (new) | new |
| batch-rotate | png | files | ok (byte) | keep | keep |
| batch-rotate | zip | files | ok (byte) | none (new) | new |
| blur-image | png | file | ok (byte) | keep | keep |
| bmp-to-png | png | file | ok (byte) | keep | keep |
| browser-mockup | png | file | ok (byte) | keep | keep |
| circle-crop | png | file | ok (byte) | keep | keep |
| code-to-image | png | none | ok (byte) | keep | keep |
| color-extractor | png | file | ok (byte) | keep | keep |
| colorize-image | png | file | ok (byte) | keep | keep |
| contact-sheet | png | files | ok (byte) | keep | keep |
| docx-to-pdf | pdf | files | ok (byte) | keep | keep |
| duotone-generator | png | file | ok (byte) | keep | keep |
| ean-barcode | png | text | ok (byte) | keep | keep |
| edge-detection | png | file | ok (byte) | keep | keep |
| emboss-image | png | file | ok (byte) | keep | keep |
| encrypt-file | enc | file | ok (byte) | none (new) | new |
| extract-audio | wav | file | ok (byte) | keep | keep |
| favicon-generator | png | file | ok (byte) | keep | keep |
| film-grain | png | file | ok (byte) | keep | keep |
| gamma-correction | png | file | ok (byte) | keep | keep |
| gif-frames | png | file | ok (byte) | remove | keep |
| gif-frames | zip | file | ok (byte) | none (new) | new |
| gif-maker | gif | files | ok (byte) | none (new) | new |
| gif-maker-media | gif | files | ok (byte) | keep | keep |
| gif-to-png | png | file | ok (byte) | keep | keep |
| grayscale-image | png | file | ok (byte) | keep | keep |
| green-screen-remover | png | file | ok (byte) | keep | keep |
| halftone-generator | png | file | ok (byte) | keep | keep |
| html-to-pdf | pdf | text | ok (byte) | keep | keep |
| hue-shift | png | file | ok (byte) | keep | keep |
| image-border | png | file | ok (byte) | keep | keep |
| image-color-blindness | png | file | ok (byte) | keep | keep |
| image-combine | png | files | ok (byte) | keep | keep |
| image-convert | png | file | ok (byte) | keep | keep |
| image-crop | png | file | ok (byte) | keep | keep |
| image-effects | png | file | ok (byte) | keep | keep |
| image-filters | png | file | ok (byte) | keep | keep |
| image-flip | png | file | ok (byte) | keep | keep |
| image-palette | png | file | ok (byte) | keep | keep |
| image-pixelate | png | file | ok (byte) | keep | keep |
| image-redact | png | file | ok (byte) | keep | keep |
| image-resize | png | file | ok (byte) | keep | keep |
| image-rotate | png | file | ok (byte) | keep | keep |
| image-split | png | file | ok (byte) | keep | keep |
| image-to-ascii | html | file | ok (byte) | none (new) | new |
| image-to-ico | ico | file | ok (byte) | keep | keep |
| image-to-ico | png | file | ok (byte) | keep | keep |
| image-transform | png | file | ok (byte) | keep | keep |
| image-transform | zip | files | ok (byte) | none (new) | new |
| image-viewer | html | file | ok (byte) | change (from png) | change |
| image-watermark | png | file | ok (byte) | keep | keep |
| images-to-pdf | pdf | files | ok (byte) | keep | keep |
| instagram-post-image | png | file | ok (byte) | keep | keep |
| instagram-story-image | png | file | ok (byte) | keep | keep |
| invert-image | png | file | ok (byte) | keep | keep |
| jpg-to-png | png | file | ok (byte) | keep | keep |
| jpg-to-webp | webp | file | ok (byte) | keep | keep |
| laptop-mockup | png | file | ok (byte) | keep | keep |
| linkedin-banner-image | png | file | ok (byte) | keep | keep |
| linkedin-post-image | png | file | ok (byte) | keep | keep |
| macos-window-frame | png | file | ok (byte) | keep | keep |
| markdown-to-pdf | pdf | text | ok (byte) | keep | keep |
| meme-generator | png | file | ok (byte) | keep | keep |
| mute-video | webm | file | ok (byte) | keep | keep |
| normalize-audio | wav | file | ok (byte) | keep | keep |
| og-image-maker | png | none | ok (byte) | keep | keep |
| pdf-add-date | pdf | file | ok (byte) | keep | keep |
| pdf-annotate | pdf | file | ok (byte) | keep | keep |
| pdf-bates | pdf | file | ok (byte) | keep | keep |
| pdf-booklet | pdf | files | ok (byte) | keep | keep |
| pdf-change-password | pdf | file | ok (byte) | rebuild | rebuild |
| pdf-compress | pdf | file | ok (byte) | keep | keep |
| pdf-crop | pdf | file | ok (byte) | keep | keep |
| pdf-delete-blank | pdf | file | ok (byte) | keep | keep |
| pdf-delete-pages | pdf | file | ok (byte) | keep | keep |
| pdf-duplicate | pdf | file | ok (byte) | keep | keep |
| pdf-extract | pdf | file | ok (byte) | keep | keep |
| pdf-extract-odd-even | pdf | file | ok (byte) | keep | keep |
| pdf-header-footer | pdf | file | ok (byte) | keep | keep |
| pdf-images | png | file | ok (byte) | remove | keep |
| pdf-images | zip | file | ok (byte) | none (new) | new |
| pdf-interleave | pdf | files | ok (byte) | keep | keep |
| pdf-margins | pdf | file | ok (byte) | keep | keep |
| pdf-merge | pdf | files | ok (byte) | keep | keep |
| pdf-n-up | pdf | files | ok (byte) | keep | keep |
| pdf-page-numbers | pdf | file | ok (byte) | none (new) | new |
| pdf-presentation | html | file | ok (byte) | change (from pdf) | change |
| pdf-protect | pdf | file | ok (byte) | rebuild | rebuild |
| pdf-remove-metadata | pdf | file | ok (byte) | keep | keep |
| pdf-reorder | pdf | file | ok (byte) | keep | keep |
| pdf-resize | pdf | file | ok (byte) | keep | keep |
| pdf-restrict | pdf | file | ok (byte) | rebuild | rebuild |
| pdf-reverse | pdf | file | ok (byte) | keep | keep |
| pdf-rotate | pdf | file | ok (byte) | keep | keep |
| pdf-screenshot | png | file | ok (byte) | keep | keep |
| pdf-sign | pdf | file | ok (byte) | keep | keep |
| pdf-split | pdf | file | ok (byte) | keep | keep |
| pdf-to-html | html | file | ok (byte) | keep | keep |
| pdf-to-images | jpeg | file | ok (byte) | none (new) | new |
| pdf-to-images | png | file | ok (byte) | remove | keep |
| pdf-to-jpg | jpeg | file | ok (byte) | keep | keep |
| pdf-to-png | png | file | ok (byte) | keep | keep |
| pdf-to-webp | webp | file | ok (byte) | keep | keep |
| pdf-unlock | pdf | file | ok (byte) | keep | keep |
| pdf-watermark | pdf | file | ok (byte) | keep | keep |
| phone-mockup | png | file | ok (byte) | keep | keep |
| photo-to-sketch | png | file | ok (byte) | keep | keep |
| pixel-art-maker | png | file | ok (byte) | keep | keep |
| placeholder-image | png | none | ok (byte) | keep | keep |
| png-to-jpg | jpeg | file | ok (byte) | keep | keep |
| png-to-webp | webp | file | ok (byte) | keep | keep |
| posterize-image | png | file | ok (byte) | keep | keep |
| pptx-to-pdf | pdf | files | ok (byte) | keep | keep |
| profile-picture-maker | png | file | ok (byte) | keep | keep |
| remove-background | png | file | ok (byte) | keep | keep |
| remove-metadata | jpeg | file | ok (byte) | none (new) | new |
| remove-metadata | png | file | ok (byte) | none (new) | new |
| remove-silence | wav | file | ok (byte) | keep | keep |
| remove-white-background | png | file | ok (byte) | keep | keep |
| reverse-audio | wav | file | ok (byte) | keep | keep |
| rounded-corners | png | file | ok (byte) | keep | keep |
| screenshot-stitch-horizontal | png | files | ok (byte) | keep | keep |
| screenshot-stitch-vertical | png | files | ok (byte) | keep | keep |
| screenshot-studio | png | file | ok (byte) | keep | keep |
| sepia-filter | png | file | ok (byte) | keep | keep |
| sharpen-image | png | file | ok (byte) | keep | keep |
| signature-extractor | png | file | ok (byte) | keep | keep |
| social-image-maker | png | file | ok (byte) | keep | keep |
| social-image-resizer | png | file | ok (byte) | keep | keep |
| solarize-image | png | file | ok (byte) | keep | keep |
| sprite-sheet-generator | png | files | ok (byte) | keep | keep |
| stereo-to-mono | wav | file | ok (byte) | keep | keep |
| svg-to-png | png | file | ok (byte) | keep | keep |
| text-favicon | ico | text | ok (byte) | keep | keep |
| text-favicon | png | text | ok (byte) | keep | keep |
| text-to-pdf | pdf | text | ok (byte) | keep | keep |
| threshold-image | png | file | ok (byte) | keep | keep |
| upc-barcode | png | text | ok (byte) | keep | keep |
| video-compress | webm | file | ok (byte) | keep | keep |
| video-converter | webm | file | ok (byte) | keep | keep |
| video-crop | webm | file | ok (byte) | keep | keep |
| video-frames | png | file | ok (byte) | none (new) | new |
| video-frames | zip | file | ok (byte) | none (new) | new |
| video-resize | webm | file | ok (byte) | keep | keep |
| video-rotate | webm | file | ok (byte) | keep | keep |
| video-speed | webm | file | ok (byte) | keep | keep |
| video-thumbnails | png | file | ok (byte) | none (new) | new |
| video-to-gif | gif | file | ok (byte) | none (new) | new |
| video-trim | webm | file | ok (byte) | keep | keep |
| vignette-effect | png | file | ok (byte) | keep | keep |
| webp-to-jpg | jpeg | file | ok (byte) | keep | keep |
| webp-to-png | png | file | ok (byte) | keep | keep |
| windows-window-frame | png | file | ok (byte) | keep | keep |
| x-header-image | png | file | ok (byte) | keep | keep |
| x-post-image | png | file | ok (byte) | keep | keep |
| youtube-banner-image | png | file | ok (byte) | keep | keep |
| youtube-thumbnail-image | png | file | ok (byte) | keep | keep |

## Text pairs

| Tool | Format | Input | Byte status | Baseline action | Current action |
|---|---|---|---|---|---|
| add-days | txt | none | ok (byte) | none (new) | new |
| age-calculator | txt | none | ok (byte) | none (new) | new |
| ascii-converter | txt | text | ok (byte) | none (new) | new |
| ascii-table | txt | none | ok (byte) | none (new) | new |
| aspect-ratio | txt | none | ok (byte) | none (new) | new |
| audio-inspector | json | file | ok (byte) | none (new) | new |
| audio-inspector | txt | file | ok (byte) | none (new) | new |
| average-calculator | txt | none | ok (byte) | none (new) | new |
| axios-generator | txt | text | ok (byte) | none (new) | new |
| base32-encoder | txt | text | ok (byte) | none (new) | new |
| base64 | txt | text | ok (byte) | none (new) | new |
| base64-decode | txt | text | ok (byte) | none (new) | new |
| binary-converter | txt | text | ok (byte) | none (new) | new |
| bmi-calculator | txt | none | ok (byte) | none (new) | new |
| bold-text-generator | txt | text | ok (byte) | none (new) | new |
| bubble-text | txt | text | ok (byte) | none (new) | new |
| calorie-calculator | txt | none | ok (byte) | none (new) | new |
| camel-case | txt | text | ok (byte) | none (new) | new |
| caption-formatter | txt | text | ok (byte) | none (new) | new |
| case-converter | txt | text | ok (byte) | none (new) | new |
| character-counter | txt | text | ok (byte) | none (new) | new |
| chmod-calculator | txt | text | ok (byte) | none (new) | new |
| cidr-splitter | txt | text | ok (byte) | none (new) | new |
| clamp-generator | txt | text | ok (byte) | none (new) | new |
| code-point-converter | txt | text | ok (byte) | none (new) | new |
| color-blindness-simulator | json | text | ok (byte) | none (new) | new |
| color-blindness-simulator | txt | text | ok (byte) | none (new) | new |
| color-tools | txt | text | ok (byte) | none (new) | new |
| constant-case | txt | text | ok (byte) | none (new) | new |
| contrast-checker | txt | text | ok (byte) | none (new) | new |
| conventional-commit | txt | text | ok (byte) | none (new) | new |
| countdown-timer | txt | none | ok (byte) | none (new) | new |
| cron-helper | txt | text | ok (byte) | none (new) | new |
| css-formatter | txt | text | ok (byte) | none (new) | new |
| css-minifier | txt | text | ok (byte) | none (new) | new |
| curl-converter | txt | text | ok (byte) | none (new) | new |
| curl-generator | txt | text | ok (byte) | none (new) | new |
| cursive-text-generator | txt | text | ok (byte) | none (new) | new |
| date-difference | txt | none | ok (byte) | none (new) | new |
| decrypt-file | txt | file | ok (byte) | none (new) | new |
| decrypt-text | txt | text | ok (byte) | none (new) | new |
| dice-roller | txt | none | ok (byte) | none (new) | new |
| dot-case | txt | text | ok (byte) | none (new) | new |
| dpi-calculator | txt | none | ok (byte) | none (new) | new |
| duplicate-files | json | folder | ok (byte) | none (new) | new |
| duplicate-files | txt | folder | ok (byte) | none (new) | new |
| duplicate-word-finder | txt | text | ok (byte) | none (new) | new |
| duration-calculator | txt | none | ok (byte) | none (new) | new |
| encrypt-text | txt | text | ok (byte) | none (new) | new |
| exif-remover | txt | file | ok (byte) | none (new) | new |
| exif-viewer | txt | file | ok (byte) | none (new) | new |
| extract-emails | txt | text | ok (byte) | none (new) | new |
| extract-hashtags | txt | text | ok (byte) | none (new) | new |
| extract-mentions | txt | text | ok (byte) | none (new) | new |
| extract-numbers | txt | text | ok (byte) | none (new) | new |
| extract-phone-numbers | txt | text | ok (byte) | none (new) | new |
| extract-urls | txt | text | ok (byte) | none (new) | new |
| fancy-text-generator | txt | text | ok (byte) | none (new) | new |
| fancy-to-plain-text | txt | text | ok (byte) | none (new) | new |
| fetch-generator | txt | text | ok (byte) | none (new) | new |
| file-compare | json | files | ok (byte) | none (new) | new |
| file-compare | txt | files | ok (byte) | none (new) | new |
| file-hash | json | file | ok (byte) | none (new) | new |
| file-hash | txt | file | ok (byte) | none (new) | new |
| file-inspector | json | file | ok (byte) | none (new) | new |
| file-size-analyzer | json | folder | ok (byte) | none (new) | new |
| file-size-analyzer | txt | folder | ok (byte) | none (new) | new |
| file-type-detector | json | file | ok (byte) | none (new) | new |
| find-replace | txt | text | ok (byte) | none (new) | new |
| folder-inspector | json | folder | ok (byte) | none (new) | new |
| font-inspector | txt | file | ok (byte) | none (new) | new |
| font-pairing | txt | none | ok (byte) | none (new) | new |
| git-branch-name | txt | text | ok (byte) | none (new) | new |
| git-commands | txt | none | ok (byte) | none (new) | new |
| github-url-parser | txt | text | ok (byte) | none (new) | new |
| gitignore-generator | txt | text | ok (byte) | none (new) | new |
| golden-ratio | txt | text | ok (byte) | none (new) | new |
| grid-calculator | txt | text | ok (byte) | none (new) | new |
| hash-generator | txt | text | ok (byte) | none (new) | new |
| hashtag-formatter | txt | text | ok (byte) | none (new) | new |
| hex-decoder | txt | text | ok (byte) | none (new) | new |
| hex-encoder | txt | text | ok (byte) | none (new) | new |
| hex-viewer | json | file | ok (byte) | none (new) | new |
| hex-viewer | txt | file | ok (byte) | none (new) | new |
| html-decode | txt | text | ok (byte) | none (new) | new |
| html-entities | txt | text | ok (byte) | none (new) | new |
| html-formatter | txt | text | ok (byte) | none (new) | new |
| html-minifier | txt | text | ok (byte) | none (new) | new |
| http-client | json | text | ok (byte) | none (new) | new |
| http-headers-reference | txt | none | ok (byte) | none (new) | new |
| http-status | txt | none | ok (byte) | none (new) | new |
| httpie-generator | txt | text | ok (byte) | none (new) | new |
| image-dimensions | json | file | ok (byte) | none (new) | new |
| image-metadata | json | file | ok (byte) | none (new) | new |
| image-to-ascii | txt | file | ok (byte) | none (new) | new |
| image-to-base64 | txt | file | ok (byte) | none (new) | new |
| ip-converter | txt | text | ok (byte) | none (new) | new |
| ip-range-to-cidr | txt | text | ok (byte) | none (new) | new |
| ipv6-calculator | txt | text | ok (byte) | none (new) | new |
| iso-8601-formatter | txt | none | ok (byte) | none (new) | new |
| italic-text-generator | txt | text | ok (byte) | none (new) | new |
| jwt-decoder | txt | text | ok (byte) | none (new) | new |
| jwt-generator | txt | text | ok (byte) | none (new) | new |
| jwt-inspect | txt | text | ok (byte) | none (new) | new |
| kebab-case | txt | text | ok (byte) | none (new) | new |
| line-break-formatter | txt | text | ok (byte) | none (new) | new |
| line-counter | txt | text | ok (byte) | none (new) | new |
| line-numbers | txt | text | ok (byte) | none (new) | new |
| lorem-ipsum | txt | none | ok (byte) | none (new) | new |
| lowercase | txt | text | ok (byte) | none (new) | new |
| markdown-link-extractor | txt | text | ok (byte) | none (new) | new |
| mime-lookup | txt | text | ok (byte) | none (new) | new |
| mock-csv | csv | none | ok (byte) | none (new) | new |
| mock-csv | json | none | ok (byte) | none (new) | new |
| mock-data-generator | csv | none | ok (byte) | none (new) | new |
| mock-data-generator | json | none | ok (byte) | none (new) | new |
| mock-json | txt | none | ok (byte) | none (new) | new |
| morse-code | txt | text | ok (byte) | none (new) | new |
| nanoid-generator | txt | none | ok (byte) | none (new) | new |
| number-base-converter | txt | text | ok (byte) | none (new) | new |
| octal-converter | txt | text | ok (byte) | none (new) | new |
| pace-calculator | txt | none | ok (byte) | none (new) | new |
| palette-generator | txt | none | ok (byte) | none (new) | new |
| paragraph-counter | txt | text | ok (byte) | none (new) | new |
| pascal-case | txt | text | ok (byte) | none (new) | new |
| path-case | txt | text | ok (byte) | none (new) | new |
| pdf-attachments | json | file | ok (byte) | none (new) | new |
| pdf-color-space | json | file | ok (byte) | none (new) | new |
| pdf-compare | json | files | ok (byte) | none (new) | new |
| pdf-compare | txt | files | ok (byte) | none (new) | new |
| pdf-fonts | json | file | ok (byte) | none (new) | new |
| pdf-inspector | json | file | ok (byte) | none (new) | new |
| pdf-page-counter | json | file | ok (byte) | none (new) | new |
| pdf-page-dimensions | json | file | ok (byte) | none (new) | new |
| pdf-size-analyzer | json | file | ok (byte) | none (new) | new |
| pdf-size-analyzer | txt | file | ok (byte) | none (new) | new |
| pdf-structure | json | file | ok (byte) | none (new) | new |
| pdf-to-text | txt | file | ok (byte) | none (new) | new |
| pdf-version | json | file | ok (byte) | none (new) | new |
| pdf-word-counter | txt | file | ok (byte) | none (new) | new |
| percentile-calculator | csv | text | ok (byte) | none (new) | new |
| percentile-calculator | json | text | ok (byte) | none (new) | new |
| px-to-rem | txt | text | ok (byte) | none (new) | new |
| query-string-builder | txt | text | ok (byte) | none (new) | new |
| query-string-parser | txt | text | ok (byte) | none (new) | new |
| random-color | txt | none | ok (byte) | none (new) | new |
| random-name | txt | none | ok (byte) | none (new) | new |
| random-number | txt | none | ok (byte) | none (new) | new |
| random-picker | txt | text | ok (byte) | none (new) | new |
| reading-time | txt | text | ok (byte) | none (new) | new |
| relative-time | txt | none | ok (byte) | none (new) | new |
| remove-duplicate-lines | txt | text | ok (byte) | none (new) | new |
| remove-empty-lines | txt | text | ok (byte) | none (new) | new |
| remove-extra-spaces | txt | text | ok (byte) | none (new) | new |
| repeated-phrase-finder | txt | text | ok (byte) | none (new) | new |
| resolution-calculator | txt | none | ok (byte) | none (new) | new |
| reverse-lines | txt | text | ok (byte) | none (new) | new |
| rot13 | txt | text | ok (byte) | none (new) | new |
| semver-calculator | txt | text | ok (byte) | none (new) | new |
| semver-parser | txt | text | ok (byte) | none (new) | new |
| sentence-case | txt | text | ok (byte) | none (new) | new |
| sentence-counter | txt | text | ok (byte) | none (new) | new |
| shuffle-lines | txt | text | ok (byte) | none (new) | new |
| slug-generator | txt | text | ok (byte) | none (new) | new |
| small-caps-text | txt | text | ok (byte) | none (new) | new |
| smart-quotes | txt | text | ok (byte) | none (new) | new |
| snake-case | txt | text | ok (byte) | none (new) | new |
| social-character-counter | txt | text | ok (byte) | none (new) | new |
| sort-lines | txt | text | ok (byte) | none (new) | new |
| sql-formatter | txt | text | ok (byte) | none (new) | new |
| sql-in-clause | txt | text | ok (byte) | none (new) | new |
| sql-insert-generator | txt | text | ok (byte) | none (new) | new |
| sql-minifier | txt | text | ok (byte) | none (new) | new |
| standard-deviation | csv | text | ok (byte) | none (new) | new |
| standard-deviation | json | text | ok (byte) | none (new) | new |
| statistics-calculator | csv | text | ok (byte) | none (new) | new |
| statistics-calculator | json | text | ok (byte) | none (new) | new |
| strikethrough-text | txt | text | ok (byte) | none (new) | new |
| strip-html-tags | txt | text | ok (byte) | none (new) | new |
| subnet-calculator | txt | text | ok (byte) | none (new) | new |
| svg-inspector | txt | file | ok (byte) | none (new) | new |
| svg-optimizer | svg | file | ok (byte) | none (new) | new |
| svg-tools | svg | file | ok (byte) | none (new) | new |
| text-analyzer | txt | text | ok (byte) | none (new) | new |
| text-cleaner | txt | text | ok (byte) | none (new) | new |
| text-redactor | txt | text | ok (byte) | none (new) | new |
| thread-splitter | txt | text | ok (byte) | none (new) | new |
| time-calculator | txt | none | ok (byte) | none (new) | new |
| timestamp-converter | txt | text | ok (byte) | none (new) | new |
| timezone-converter | txt | none | ok (byte) | none (new) | new |
| title-case | txt | text | ok (byte) | none (new) | new |
| totp-generator | txt | none | ok (byte) | none (new) | new |
| trim-whitespace | txt | text | ok (byte) | none (new) | new |
| unicode-converter | txt | text | ok (byte) | none (new) | new |
| unicode-inspector | txt | text | ok (byte) | none (new) | new |
| unix-timestamp | txt | text | ok (byte) | none (new) | new |
| uppercase | txt | text | ok (byte) | none (new) | new |
| upside-down-text | txt | text | ok (byte) | none (new) | new |
| url-cleaner | txt | text | ok (byte) | none (new) | new |
| url-decoder | txt | text | ok (byte) | none (new) | new |
| url-encoder | txt | text | ok (byte) | none (new) | new |
| url-parser | txt | text | ok (byte) | none (new) | new |
| utm-builder | txt | text | ok (byte) | none (new) | new |
| utm-cleaner | txt | text | ok (byte) | none (new) | new |
| uuid-generator | txt | none | ok (byte) | none (new) | new |
| video-inspector | json | file | ok (byte) | none (new) | new |
| video-inspector | txt | file | ok (byte) | none (new) | new |
| viewport-calculator | txt | text | ok (byte) | none (new) | new |
| week-number | txt | none | ok (byte) | none (new) | new |
| weighted-average | txt | none | ok (byte) | none (new) | new |
| whitespace-visualizer | txt | text | ok (byte) | none (new) | new |
| word-counter | txt | text | ok (byte) | none (new) | new |
| working-days | txt | none | ok (byte) | none (new) | new |
| world-clock | txt | none | ok (byte) | none (new) | new |
| xml-formatter | txt | text | ok (byte) | none (new) | new |
| xml-validator | txt | text | ok (byte) | none (new) | new |
| yaml-formatter | txt | text | ok (byte) | none (new) | new |

## Surface pairs

| Tool | Format | Input | Byte status | Baseline action | Current action |
|---|---|---|---|---|---|
| amount-in-words | txt | none | ok (download) | none (new) | new |
| area-converter | txt | none | ok (download) | none (new) | new |
| background-generator | png | none | ok (byte) | hold | hold |
| batch-compress | jpeg | files | ok (byte) | none (new) | new |
| batch-compress | png | files | ok (byte) | hold | hold |
| batch-compress | webp | files | ok (byte) | none (new) | new |
| batch-compress | zip | files | ok (byte) | none (new) | new |
| bill-generator | pdf | none | ok (byte) | hold | hold |
| binaural-beats | wav | none | ok (byte) | hold | hold |
| border-radius | txt | none | ok (download) | none (new) | new |
| break-even-calculator | txt | none | ok (download) | none (new) | new |
| browser-info | txt | none | ok (download) | none (new) | new |
| bytes-converter | txt | none | ok (download) | none (new) | new |
| cagr-calculator | txt | none | ok (download) | none (new) | new |
| commission-calculator | txt | none | ok (download) | none (new) | new |
| compound-interest | txt | none | ok (download) | none (new) | new |
| conversion-rate | txt | none | ok (download) | none (new) | new |
| cpc-calculator | txt | none | ok (download) | none (new) | new |
| cpm-calculator | txt | none | ok (download) | none (new) | new |
| credit-note | pdf | none | ok (byte) | hold | hold |
| css-blob-generator | txt | none | ok (download) | none (new) | new |
| css-button-generator | txt | none | ok (download) | none (new) | new |
| css-noise-generator | txt | none | ok (download) | none (new) | new |
| css-pattern-generator | txt | none | ok (download) | none (new) | new |
| css-playground | html | text | ok (byte) | none (new) | new |
| css-shadow | txt | none | ok (download) | none (new) | new |
| csv-analyzer | csv | text | ok (download) | none (new) | new |
| csv-analyzer | json | text | ok (download) | none (new) | new |
| csv-chart | png | text | ok (byte) | hold | hold |
| csv-chart | svg | text | ok (download) | none (new) | new |
| csv-cleaner | csv | text | ok (download) | none (new) | new |
| csv-cleaner | json | text | ok (download) | none (new) | new |
| csv-delimiter-converter | csv | text | ok (download) | none (new) | new |
| csv-delimiter-converter | json | text | ok (download) | none (new) | new |
| csv-duplicates | csv | text | ok (download) | none (new) | new |
| csv-duplicates | json | text | ok (download) | none (new) | new |
| csv-formatter | csv | text | ok (download) | none (new) | new |
| csv-formatter | json | text | ok (byte) | none (new) | new |
| csv-merge-columns | csv | text | ok (byte) | none (new) | new |
| csv-merge-columns | json | text | ok (byte) | none (new) | new |
| csv-missing | csv | text | ok (byte) | none (new) | new |
| csv-missing | json | text | ok (byte) | none (new) | new |
| csv-sort-filter | csv | text | ok (byte) | none (new) | new |
| csv-sort-filter | json | text | ok (byte) | none (new) | new |
| csv-split-column | csv | text | ok (byte) | none (new) | new |
| csv-split-column | json | text | ok (byte) | none (new) | new |
| csv-studio | csv | text | ok (byte) | none (new) | new |
| csv-studio | json | text | ok (byte) | none (new) | new |
| csv-to-json | csv | text | ok (byte) | none (new) | new |
| csv-to-json | json | text | ok (byte) | none (new) | new |
| csv-to-sql | csv | text | ok (byte) | none (new) | new |
| csv-to-sql | json | text | ok (byte) | none (new) | new |
| csv-to-tsv | csv | text | ok (byte) | none (new) | new |
| csv-to-tsv | json | text | ok (byte) | none (new) | new |
| csv-validator | csv | text | ok (byte) | none (new) | new |
| csv-validator | json | text | ok (byte) | none (new) | new |
| ctr-calculator | txt | none | ok (byte) | none (new) | new |
| diff-checker | txt | text | ok (byte) | none (new) | new |
| discount-calculator | txt | none | ok (byte) | none (new) | new |
| dtmf-generator | wav | none | ok (byte) | hold | hold |
| electricity-cost-calculator | txt | none | ok (byte) | none (new) | new |
| emi-calculator | txt | none | ok (byte) | none (new) | new |
| expense-report | pdf | none | ok (byte) | hold | hold |
| exponent-calculator | txt | none | ok (byte) | none (new) | new |
| factorial-calculator | txt | none | ok (byte) | none (new) | new |
| fraction-calculator | txt | none | ok (byte) | none (new) | new |
| freelance-rate-calculator | txt | none | ok (byte) | none (new) | new |
| frequency-sweep | wav | none | ok (byte) | hold | hold |
| fuel-cost-calculator | txt | none | ok (byte) | none (new) | new |
| gcd-lcm | txt | none | ok (byte) | none (new) | new |
| glassmorphism-generator | txt | none | ok (byte) | none (new) | new |
| gradient-generator | txt | none | ok (byte) | none (new) | new |
| html-playground | html | text | ok (byte) | none (new) | new |
| html-to-markdown | md | text | ok (byte) | none (new) | new |
| image-compare | png | file | ok (byte) | hold | hold |
| image-compress | png | file | ok (byte) | hold | hold |
| image-optimizer | webp | file | ok (byte) | none (new) | new |
| inflation-calculator | txt | none | ok (byte) | none (new) | new |
| invoice-generator | pdf | none | ok (byte) | hold | hold |
| invoice-hours | pdf | none | ok (byte) | hold | hold |
| javascript-playground | txt | text | blocked (byte) | none (new) | new |
| json-diff | txt | text | ok (byte) | none (new) | new |
| json-escape | json | text | ok (byte) | none (new) | new |
| json-flatten | json | text | ok (byte) | none (new) | new |
| json-formatter | json | text | ok (byte) | none (new) | new |
| json-minifier | json | text | ok (byte) | none (new) | new |
| json-path | json | text | ok (byte) | none (new) | new |
| json-schema | json | text | ok (byte) | none (new) | new |
| json-sort-keys | json | text | ok (byte) | none (new) | new |
| json-studio | json | text | ok (byte) | none (new) | new |
| json-to-csv | csv | text | ok (byte) | none (new) | new |
| json-to-csv | json | text | ok (byte) | none (new) | new |
| json-to-sql | txt | text | ok (byte) | none (new) | new |
| json-to-typescript | txt | text | ok (byte) | none (new) | new |
| json-unescape | txt | text | ok (byte) | none (new) | new |
| json-unflatten | json | text | ok (byte) | none (new) | new |
| json-validator | json | text | ok (byte) | none (new) | new |
| json-viewer | json | text | ok (byte) | none (new) | new |
| key-pair-generator | txt | none | ok (byte) | none (new) | new |
| keyboard-tester | json | none | ok (download) | none (new) | new |
| keyboard-tester | txt | none | ok (download) | none (new) | new |
| length-converter | txt | none | ok (byte) | none (new) | new |
| loan-calculator | txt | none | ok (byte) | none (new) | new |
| logarithm-calculator | txt | none | ok (byte) | none (new) | new |
| markdown-diff | txt | text | ok (byte) | none (new) | new |
| markdown-editor | html | text | ok (byte) | none (new) | new |
| markdown-editor | md | text | ok (byte) | none (new) | new |
| markdown-formatter | txt | text | ok (byte) | none (new) | new |
| markdown-preview | html | text | ok (byte) | none (new) | new |
| markdown-to-html | html | text | ok (byte) | none (new) | new |
| markdown-toc | txt | text | ok (byte) | none (new) | new |
| markup-calculator | txt | none | ok (byte) | none (new) | new |
| mesh-gradient-generator | png | none | ok (byte) | hold | hold |
| metronome | wav | none | ok (byte) | none (new) | new |
| modulo-calculator | txt | none | ok (byte) | none (new) | new |
| mortgage-calculator | txt | none | ok (byte) | none (new) | new |
| neo-brutalism-generator | txt | none | ok (byte) | none (new) | new |
| neumorphism-generator | txt | none | ok (byte) | none (new) | new |
| noise-generator | wav | none | ok (byte) | none (new) | new |
| noise-texture-generator | png | none | ok (byte) | hold | hold |
| number-to-words | txt | none | ok (byte) | none (new) | new |
| packing-slip | pdf | none | ok (byte) | hold | hold |
| passphrase-generator | txt | none | ok (byte) | none (new) | new |
| password-generator | txt | none | ok (byte) | none (new) | new |
| pattern-generator | png | none | ok (byte) | hold | hold |
| pdf-editor | pdf | file | ok (byte) | hold | hold |
| pdf-flatten | pdf | file | ok (byte) | hold | hold |
| pdf-organizer | pdf | file | ok (byte) | hold | hold |
| pdf-redact | pdf | file | ok (byte) | hold | hold |
| pdf-studio | pdf | file | ok (byte) | hold | hold |
| pdf-viewer | pdf | file | ok (byte) | hold | hold |
| percentage-calculator | txt | none | ok (byte) | none (new) | new |
| percentage-change | txt | none | ok (byte) | none (new) | new |
| photo-editor | png | file | ok (byte) | hold | hold |
| pin-generator | txt | none | ok (byte) | none (new) | new |
| prime-checker | txt | none | ok (byte) | none (new) | new |
| profit-margin | txt | none | ok (byte) | none (new) | new |
| proforma-invoice | pdf | none | ok (byte) | hold | hold |
| proportion-calculator | txt | none | ok (byte) | none (new) | new |
| purchase-order | pdf | none | ok (byte) | hold | hold |
| qr-generator | png | text | ok (byte) | hold | hold |
| qr-generator | svg | text | ok (byte) | none (new) | new |
| qr-scanner | txt | file | ok (download) | none (new) | new |
| quadratic-solver | txt | none | ok (byte) | none (new) | new |
| quote-generator | pdf | none | ok (byte) | hold | hold |
| random-base64 | txt | none | ok (byte) | none (new) | new |
| random-hex | txt | none | ok (byte) | none (new) | new |
| random-string | txt | none | ok (byte) | none (new) | new |
| ratio-calculator | txt | none | ok (byte) | none (new) | new |
| receipt-generator | pdf | none | ok (byte) | hold | hold |
| regex-escape | txt | text | ok (byte) | none (new) | new |
| regex-library | txt | text | ok (byte) | none (new) | new |
| regex-match-extractor | txt | text | ok (byte) | none (new) | new |
| regex-splitter | txt | text | ok (byte) | none (new) | new |
| regex-tester | txt | text | ok (byte) | none (new) | new |
| responsive-font-calculator | txt | none | ok (byte) | none (new) | new |
| revenue-calculator | txt | none | ok (byte) | none (new) | new |
| roas-calculator | txt | none | ok (byte) | none (new) | new |
| roi-calculator | txt | none | ok (byte) | none (new) | new |
| roman-numerals | txt | none | ok (byte) | none (new) | new |
| rsa-key-generator | txt | none | ok (byte) | none (new) | new |
| rule-of-72 | txt | none | ok (byte) | none (new) | new |
| salary-calculator | txt | none | ok (byte) | none (new) | new |
| savings-goal | txt | none | ok (byte) | none (new) | new |
| scientific-calculator | txt | none | ok (byte) | none (new) | new |
| screen-recorder | webm | screen | blocked (byte) | hold | hold |
| secret-generator | txt | none | ok (byte) | none (new) | new |
| simple-interest | txt | none | ok (byte) | none (new) | new |
| sip-calculator | txt | none | ok (byte) | none (new) | new |
| spacing-calculator | txt | none | ok (byte) | none (new) | new |
| speed-converter | txt | none | ok (byte) | none (new) | new |
| split-bill | txt | none | ok (byte) | none (new) | new |
| ssh-key-generator | txt | none | ok (byte) | none (new) | new |
| temperature-converter | txt | none | ok (byte) | none (new) | new |
| text-diff | txt | text | ok (byte) | none (new) | new |
| text-shadow-generator | txt | none | ok (byte) | none (new) | new |
| tip-calculator | txt | none | ok (byte) | none (new) | new |
| tone-generator | wav | none | ok (byte) | none (new) | new |
| tsv-to-csv | csv | text | ok (byte) | none (new) | new |
| tsv-to-csv | json | text | ok (byte) | none (new) | new |
| type-scale | txt | none | ok (byte) | none (new) | new |
| unit-converter | txt | none | ok (byte) | none (new) | new |
| unit-price | txt | none | ok (byte) | none (new) | new |
| user-agent | txt | text | ok (byte) | none (new) | new |
| vat-calculator | txt | none | ok (byte) | none (new) | new |
| vcard-qr | png | text | ok (byte) | hold | hold |
| vcard-qr | svg | text | ok (byte) | none (new) | new |
| voice-recorder | wav | microphone | ok (byte) | hold | hold |
| volume-converter | txt | none | ok (byte) | none (new) | new |
| webcam-photo | png | camera | ok (byte) | hold | hold |
| webcam-recorder | webm | camera | ok (byte) | hold | hold |
| weight-converter | txt | none | ok (byte) | none (new) | new |
| wifi-qr | png | text | ok (byte) | hold | hold |
| wifi-qr | svg | text | ok (byte) | none (new) | new |
| yaml-json | json | text | ok (byte) | none (new) | new |
| zip-browser | txt | file | ok (download) | none (new) | new |
| zip-create | zip | files | ok (byte) | hold | hold |
| zip-tool | zip | file | ok (byte) | hold | hold |

## Hidden pairs

| Tool | Format | Input | Byte status | Baseline action | Current action | Reason |
|---|---|---|---|---|---|---|
| mute-video | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| screen-recorder | mp4 | screen | blocked (byte) | hold | hidden | MP4 hidden until a Firefox gate is approved |
| video-compress | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-converter | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-crop | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-resize | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-rotate | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-speed | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| video-trim | mp4 | file | skipped (byte) | rebuild | rebuild (hidden) | MP4 hidden until a Firefox gate is approved |
| webcam-recorder | mp4 | camera | blocked (byte) | hold | hidden | MP4 hidden until a Firefox gate is approved |

## Removed pairs

| Tool | Format | Baseline action | Current state |
|---|---|---|---|
| audio-inspector | wav | remove | not declared |
| audio-spectrogram | wav | remove | not declared |
| audio-waveform | wav | remove | not declared |
| batch-convert | png | keep | not declared |
| batch-rename | blob | keep | not declared |
| color-blindness-simulator | png | keep | not declared |
| css-pattern-generator | png | hold | not declared |
| decrypt-file | blob | keep | not declared |
| duplicate-files | blob | remove | not declared |
| encrypt-file | blob | keep | not declared |
| file-compare | blob | remove | not declared |
| file-size-analyzer | blob | remove | not declared |
| gif-maker | png | remove | not declared |
| image-optimizer | png | hold | not declared |
| image-to-ascii | png | remove | not declared |
| pdf-compare | pdf | remove | not declared |
| pdf-screenshot | jpeg | remove | not declared |
| pdf-screenshot | webp | remove | not declared |
| pdf-size-analyzer | pdf | remove | not declared |
| pdf-to-jpg | png | remove | not declared |
| pdf-to-jpg | webp | remove | not declared |
| pdf-to-png | jpeg | remove | not declared |
| pdf-to-png | webp | remove | not declared |
| pdf-to-webp | jpeg | remove | not declared |
| pdf-to-webp | png | remove | not declared |
| qr-scanner | png | hold | not declared |
| video-frames | mp4 | remove | not declared |
| video-frames | webm | remove | not declared |
| video-inspector | mp4 | remove | not declared |
| video-inspector | webm | remove | not declared |
| video-thumbnails | mp4 | remove | not declared |
| video-thumbnails | webm | remove | not declared |
| video-to-gif | mp4 | remove | not declared |
| video-to-gif | webm | remove | not declared |
| zip-browser | zip | hold | not declared |

The `decrypt-file` blob and `encrypt-file` blob pairs in the list above were superseded by the export overrides in `scripts/validate-catalog.mjs`: `encrypt-file` exports `enc`, and `decrypt-file` exports `txt`.
