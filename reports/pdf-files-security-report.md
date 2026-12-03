# PDF, Files and Security implementation report

Owner: `pdf-files-security` (task-6). Date: 2026-12-04.

Scope: `src/features/pdf/**`, `src/features/files/**`, `src/features/security/**`, and this report. No files were written outside this scope.

The source of truth for impl ids is `reports/impl-map.md`. The runner loads `spec.impl` through `src/core/runner.ts`. Each canonical impl module reads the merged `preset` and `input.options`, then dispatches to the right operation. All modules default-export a `ToolImplementation`. No module accesses the DOM at load time. Cancellation is checked with `ctx.signal`; progress is sent with `ctx.onProgress`.

## Coverage

Status legend: **Full** = the advertised function runs locally. **Limited** = the function runs with a stated restriction. **Error** = the tool throws a specific unsupported-input error. **Delegated** = the impl id belongs to another family; this family did not create it.

### PDF (61 tools)

| Tool slug | Impl id | Preset | Status | Capability |
| --- | --- | --- | --- | --- |
| images-to-pdf | `images-to-pdf` | — | Full | PNG/JPEG embedded directly; WebP/AVIF/BMP/GIF rasterized via canvas |
| pdf-studio | `pdf-studio` | — | Full | Workspace; merges multiple PDFs or normalizes one |
| pdf-editor | `pdf-studio` | `mode:editor` | Full | Apply annotation marks and a watermark |
| pdf-viewer | `pdf-studio` | `mode:viewer` | Full | Render first page as preview; PDF.js decode |
| pdf-compress | `pdf-compress` | — | Limited | Object-stream mode keeps text; raster mode removes text |
| pdf-merge | `pdf-merge` | — | Full | Copy pages from N PDFs in order |
| pdf-split | `pdf-split` | — | Full | Ranges, each page, every N pages; multi-file output |
| pdf-extract | `pdf-split` | `mode:extract` | Full | Keep selected ranges |
| pdf-delete-pages | `pdf-split` | `mode:delete-pages` | Full | Drop selected ranges |
| pdf-reorder | `pdf-split` | `mode:reorder` | Full | Explicit order, index map or move-from/to |
| pdf-rotate | `pdf-split` | `mode:rotate` | Full | Page rotation in degrees |
| pdf-duplicate | `pdf-split` | `mode:duplicate` | Full | Duplicate selected pages |
| pdf-reverse | `pdf-split` | `mode:reverse` | Full | Reverse page order |
| pdf-organizer | `pdf-studio` | `mode:organizer` | Full | Visual grid surface; reorder/rotate/delete/extract/crop operations |
| pdf-annotate | `pdf-annotate` | — | Full | Highlight, underline, strikeout, rectangle, ink, note |
| pdf-sign | `pdf-annotate` | `mode:sign` | Limited | Drawn visual signature, not cryptographic |
| pdf-to-images | `pdf-to-images` | — | Full | PDF.js render to PNG/JPEG/WebP at set DPI |
| pdf-to-text | `pdf-to-text` | — | Limited | Text layer only; scanned pages need OCR |
| pdf-inspector | `pdf-inspector` | — | Full | View and edit title, author, subject, keywords, creator |
| pdf-remove-metadata | `pdf-inspector` | `mode:remove-metadata` | Limited | Clears info dict and catalog XMP reference |
| pdf-size-analyzer | `pdf-inspector` | `mode:size-analyzer` | Limited | Sizes from content streams and image XObjects; fonts estimated |
| pdf-watermark | `pdf-annotate` | `mode:watermark` | Full | Rotated, opaque text stamp |
| pdf-page-numbers | `pdf-annotate` | `mode:page-numbers` | Full | Position, format, start, margin |
| pdf-images | `pdf-to-images` | `format:images` | Limited | DCT/JPX verbatim; Flate raw pixels via canvas; some colour spaces skipped |
| pdf-screenshot | `pdf-to-images` | `format:pdf-screenshot` | Full | Crop a region of a rendered page |
| pdf-delete-blank | `pdf-split` | `mode:delete-blank` | Full | Drop ranges such as `2-4,9` |
| pdf-compare | `pdf-compare` | — | Limited | Sampled pixel difference score; optional red diff overlay |
| pdf-redact | `pdf-redact` | — | Limited | Drawn regions or find-text; output rasterized so text is gone |
| pdf-header-footer | `pdf-annotate` | `mode:header-footer` | Full | File name, date, page number, custom text |
| pdf-add-date | `pdf-annotate` | `mode:add-date` | Full | Date stamp |
| pdf-bates | `pdf-annotate` | `mode:bates` | Full | Prefix plus zero-padded sequence |
| pdf-flatten | `pdf-studio` | `mode:flatten` | Limited | `PDFForm.flatten()`; XFA forms not supported |
| pdf-structure | `pdf-inspector` | `mode:structure` | Limited | Version, fonts, colour spaces, images, annotations, page boxes |
| pdf-page-counter | `pdf-inspector` | `mode:page-counter` | Full | Page count and paper size histogram |
| pdf-page-dimensions | `pdf-inspector` | `mode:page-dimensions` | Full | Size, paper name, rotation, CropBox per page |
| pdf-version | `pdf-inspector` | `mode:version` | Full | Header version, encryption, linearization, tagging |
| pdf-fonts | `pdf-inspector` | `mode:fonts` | Limited | Base font names; embedding status inferred from names |
| pdf-attachments | `pdf-inspector` | `mode:attachments` | Limited | Names and bytes from `/Names → /EmbeddedFiles` |
| pdf-color-space | `pdf-inspector` | `mode:color-space` | Limited | Declared colour spaces and image colour spaces |
| text-to-pdf | `text-to-pdf` | — | Full | Wrap text to page with standard fonts |
| markdown-to-pdf | `text-to-pdf` | `source:markdown` | Limited | Headings, lists, quotes; code blocks are plain text |
| docx-to-pdf | `text-to-pdf` | `source:docx` | Limited | `word/document.xml` paragraphs and heading levels; no tables/images |
| pptx-to-pdf | `text-to-pdf` | `source:pptx` | Limited | Slide `<a:t>` text, one slide per section; no shapes/themes |
| html-to-pdf | `text-to-pdf` | `source:html` | Limited | Sanitized text and structure; no CSS layout |
| pdf-word-counter | `pdf-to-text` | `mode:word-counter` | Limited | Counts from text layer only |
| pdf-to-html | `pdf-to-text` | `mode:to-html` | Limited | Text layer to semantic paragraphs |
| pdf-presentation | `pdf-presentation` | — | Full | Self-contained HTML slideshow with keyboard navigation |
| pdf-to-webp | `pdf-to-images` | `format:webp` | Limited | Browser must support WebP canvas encoding |
| pdf-to-jpg | `pdf-to-images` | `format:jpg` | Full | JPEG render |
| pdf-to-png | `pdf-to-images` | `format:png` | Full | Lossless PNG render |
| pdf-extract-odd-even | `pdf-split` | `mode:extract-odd-even` | Full | Odd or even pages for duplex scans |
| pdf-unlock | `pdf-unlock` | — | Limited | Empty-password open via PDF.js; rebuild from rendered pages |
| pdf-protect | `pdf-unlock` | `mode:protect` | **Error** | No write-side encryption in pdf-lib; specific `PdfUnsupportedError` |
| pdf-change-password | `pdf-unlock` | `mode:change-password` | **Error** | Needs encrypt writer; specific `PdfUnsupportedError` |
| pdf-restrict | `pdf-unlock` | `mode:restrict` | **Error** | Needs security handler; specific `PdfUnsupportedError` |
| pdf-n-up | `pdf-merge` | `mode:n-up` | Full | 2/4/6/9/16 pages per sheet via embedded form XObjects |
| pdf-booklet | `pdf-merge` | `mode:booklet` | Full | Imposed page order and two-up sheets |
| pdf-crop | `pdf-split` | `mode:crop` | Limited | Sets CropBox; content remains in the file |
| pdf-resize | `pdf-split` | `mode:resize` | Full | A4/Letter/A3/A5/Legal, portrait or landscape |
| pdf-margins | `pdf-split` | `mode:margins` | Limited | Enlarges MediaBox; content is not scaled or reflowed |
| pdf-interleave | `pdf-merge` | `mode:interleave` | Full | Front/back interleaving with optional back-first |

### Files (17 tools)

| Tool slug | Impl id | Preset | Status | Capability |
| --- | --- | --- | --- | --- |
| batch-images | `batch-images` | — | Delegated | Owned by images-design |
| file-inspector | `file-inspector` | — | Full | Size, declared type, signature, SHA-256/SHA-512, hex preview |
| zip-tool (ZIP Extractor) | `zip-tool` | — | Full | Browse and extract all files |
| zip-create | `zip-tool` | `tab:create` | Full | fflate ZIP, four compression levels, folder paths |
| file-type-detector | `file-inspector` | `mode:file-type-detector` | Full | 19 magic signatures + text heuristic |
| file-size-analyzer | `file-inspector` | `mode:file-size-analyzer` | Full | Sorted file size table |
| batch-rename | `batch-rename` | — | Full | Prefix, suffix, numbering, case, find/replace; ZIP output |
| duplicate-files | `file-inspector` | `mode:duplicate-files` | Full | SHA-256 groups across dropped files |
| file-compare | `file-inspector` | `mode:file-compare` | Full | Byte compare, first difference, both hashes |
| folder-inspector | `file-inspector` | `mode:folder-inspector` | Full | Count and bytes per extension |
| zip-browser | `zip-tool` | `tab:browse` | Full | Entry table without extraction |
| hex-viewer | `file-inspector` | `mode:hex-viewer` | Full | Offset, hex bytes, ASCII column, searchable length limit |
| contact-sheet | `contact-sheet` | — | Delegated | Owned by images-design |
| mime-lookup | `http-status` | `kind:mime-lookup` | Delegated | Owned by text-data-dev |
| file-hash | `hash-generator` | `source:file` | Full | SHA-1/256/384/512 and HMAC over file bytes |
| encrypt-file | `encrypt-file` | — | Full | PBKDF2-SHA256 250k + AES-256-GCM `.enc` container |
| decrypt-file | `encrypt-file` | `mode:decrypt` | Full | Reverse of the same container |

### Security (36 tools)

| Tool slug | Impl id | Preset | Status | Capability |
| --- | --- | --- | --- | --- |
| password-generator | `password-generator` | — | Full | Rejection sampling; class coverage; entropy label |
| passphrase-generator | `password-generator` | `mode:passphrase` | Full | 2–20 words, separator, capitalize, digit |
| random-string | `password-generator` | `mode:string` | Full | Custom charset or URL-safe alphabet |
| secret-generator | `password-generator` | `mode:secret` | Full | Hex or Base64URL key from secure bytes |
| exif-viewer | `exif-viewer` | — | Full | exifr fields with GPS warning |
| exif-remover | `exif-viewer` | `mode:remove` | Limited | JPEG/PNG container rewrite; other formats re-encode to PNG |
| text-redactor | `text-redactor` | — | Full | Email, phone, card, SSN, IP, URL, date, custom terms |
| jwt-inspect (Token Inspector) | `jwt-decoder` | `mode:inspect` | Limited | Claims, expiry status, optional HMAC verify |
| random-hex | `password-generator` | `mode:hex` | Full | 1–128 bytes |
| random-base64 | `password-generator` | `mode:base64` | Full | Base64URL bytes |
| pin-generator | `password-generator` | `mode:pin` | Full | 3–16 digits |
| file-hash | `hash-generator` | `source:file` | Full | Same as Files entry |
| encrypt-file | `encrypt-file` | — | Full | Same as Files entry |
| decrypt-file | `encrypt-file` | `mode:decrypt` | Full | Same as Files entry |
| encrypt-text | `encrypt-text` | — | Full | Password text to Base64 container |
| decrypt-text | `encrypt-text` | `mode:decrypt` | Full | Reverse of the same container |
| totp-generator | `totp-generator` | — | Full | TOTP/HOTP, otpauth parse, PNG data URL + SVG QR |
| key-pair-generator | `key-pair-generator` | — | Limited | Ed25519/RSA/ECDSA; SPKI/PKCS#8 PEM, JWK, SSH public |
| ssh-key-generator | `key-pair-generator` | `kind:ssh` | Limited | `id.pub` OpenSSH public line; no OpenSSH private format |
| rsa-key-generator | `key-pair-generator` | `kind:rsa` | Full | RSA 2048–4096 in PEM and JWK |
| image-metadata | `image-metadata` | — | Delegated | Owned by images-design |
| remove-metadata | `remove-metadata` | — | Delegated | Owned by images-design |
| image-redact | `image-redact` | — | Delegated | Owned by images-design |
| pdf-remove-metadata | `pdf-inspector` | `mode:remove-metadata` | Limited | Same as PDF entry |
| pdf-redact | `pdf-redact` | — | Limited | Same as PDF entry |
| pdf-unlock | `pdf-unlock` | — | Limited | Same as PDF entry |
| pdf-protect | `pdf-unlock` | `mode:protect` | **Error** | Same as PDF entry |
| pdf-change-password | `pdf-unlock` | `mode:change-password` | **Error** | Same as PDF entry |
| pdf-restrict | `pdf-unlock` | `mode:restrict` | **Error** | Same as PDF entry |
| jwt-decoder | `jwt-decoder` | — | Limited | Decode header/claims; verify HMAC only |
| base64 | `base64` | — | Delegated | Owned by text-data-dev |
| hash-generator | `hash-generator` | — | Full | Four digests and HMAC over text |
| uuid-generator | `uuid-generator` | — | Full | UUID v4, v7, Nano ID preset |
| url-cleaner | `url-parser` | `mode:url-cleaner` | Delegated | Owned by text-data-dev |
| jwt-generator | `jwt-decoder` | `mode:generator` | Limited | Sign HS256/HS384/HS512 |
| file-inspector | `file-inspector` | — | Full | Same as Files entry |

## Implemented modules

Canonical impl ids (27): `batch-rename`, `encrypt-file`, `encrypt-text`, `exif-viewer`, `file-inspector`, `hash-generator`, `images-to-pdf`, `jwt-decoder`, `key-pair-generator`, `password-generator`, `pdf-annotate`, `pdf-compare`, `pdf-compress`, `pdf-inspector`, `pdf-merge`, `pdf-presentation`, `pdf-redact`, `pdf-split`, `pdf-studio`, `pdf-to-images`, `pdf-to-text`, `pdf-unlock`, `text-redactor`, `text-to-pdf`, `totp-generator`, `uuid-generator`, `zip-tool`.

Direct alias modules were also written for callers that use the slug as the impl id. Examples: `pdf-rotate.ts`, `pdf-extract.ts`, `pdf-watermark.ts`, `pdf-to-jpg.ts`, `pdf-to-png.ts`, `pdf-to-webp.ts`, `pdf-images.ts`, `pdf-screenshot.ts`, `pdf-structure.ts`, `pdf-attachments.ts`, `markdown-to-pdf.ts`, `docx-to-pdf.ts`, `pptx-to-pdf.ts`, `html-to-pdf.ts`, `decrypt-file.ts`, `rsa-key-generator.ts`, `ssh-key-generator.ts`, `passphrase-generator.ts`, `pin-generator.ts`, `file-hash.ts`, `exif-remover.ts`. All alias modules delegate to the canonical implementation or to the shared helper for that family.

Surfaces (5): `pdf-studio.surface.tsx`, `pdf-redact.surface.tsx`, `zip-tool.surface.tsx`, `password-generator.surface.tsx`, `key-pair-generator.surface.tsx`.

Helper folders are excluded from manifest generation: `src/features/pdf/helpers/`, `src/features/files/helpers/`, `src/features/security/helpers/`.

## Capability limitations

### PDF encryption

`pdf-lib` 1.17.1 has no write-side encryption. `LoadOptions.ignoreEncryption` only bypasses the load guard; content streams stay encrypted. Therefore:

- `pdf-protect`, `pdf-change-password` and `pdf-restrict` throw `PdfUnsupportedError` with a specific message. They do not produce a fake output file.
- `pdf-unlock` opens the file with PDF.js and an empty password. When a non-empty user password is required, it throws `PdfProtectedError`. When the empty password works, it renders pages and rebuilds an unencrypted PDF. The text layer, links and form fields are lost.
- Other PDF tools call `loadPdf`, which throws `PdfProtectedError` on an encrypted document before any output is created.

### OCR

There is no OCR engine in this build. `pdf-to-text`, `pdf-word-counter`, `pdf-to-html` and `pdf-redact` read the embedded text layer only. A scanned page yields no words; the tools return a notice instead of inventing text. Search-based redaction cannot find text in a scan; drawn regions still work.

### Redaction

`pdf-redact` paints black rectangles on a rendered page and embeds the result as an image. The original text layer is discarded, so removed text is not recoverable from the output. The cost is loss of selectable text, links, bookmarks and vector quality.

### Key formats

WebCrypto exports JWK and PEM. Public PEM uses SPKI; private PEM uses PKCS#8. OpenSSH public keys are built from JWK parameters for Ed25519, ECDSA P-256 and RSA. OpenSSH private keys require bcrypt KDF and are **not** generated; PGP and PuTTY PPK are **not** generated. Ed25519 is unavailable in some browsers; the module reports that as a specific error rather than falling back to a weaker algorithm.

### JWT algorithms

HS256, HS384 and HS512 sign and verify with HMAC. RS256, PS256, ES256 and EdDSA are decoded but not signed or verified in this module. The decode tool states this in its notice.

### Other honest limits

- `pdf-sign` draws a visual signature. It is not a PKCS#7 digital signature.
- `pdf-compare` samples every fourth pixel and flags differences above a threshold; the score is indicative, not exact.
- `pdf-crop` changes the CropBox and `pdf-margins` changes the MediaBox. Page content is not reflowed or removed.
- `pdf-attachments` reads the standard `/Names → /EmbeddedFiles` tree. Non-standard attachment trees may be missed.
- `pdf-images` skips Indexed, 1-bit and 16-bit raw images; JPEG (`DCTDecode`) and JPEG 2000 (`JPXDecode`) streams are returned verbatim. CMYK raw images are converted to RGB.
- `pdf-flatten` uses `PDFForm.flatten()`. XFA forms are not supported.
- `exif-remover` rewrites JPEG segments and PNG chunks without touching pixels. Other formats are re-encoded to PNG, which can change pixel values.
- File and text encryption use a project-specific `.enc` container with PBKDF2-SHA256 (250,000 iterations) and AES-256-GCM. It is not compatible with other tools' encrypted files. A lost password cannot be recovered.
- Hash generation offers SHA-1 for legacy checksum verification only.

## Tests

Four new test files were added, all under `helpers/` so the manifest generator ignores them:

| Test file | Checks |
| --- | --- |
| `src/features/pdf/helpers/pdf.test.ts` | Page range parsing (ranges, lists, open ends, odd/even), invalid ranges, colour parsing, ASCII-safe text |
| `src/features/files/helpers/crypto.test.ts` | SHA-256 vector, AES-GCM encrypt/decrypt round trip, wrong-password rejection, container rejection, magic-byte detection, MIME maps, hex dump format |
| `src/features/security/helpers/random.test.ts` | Charset adherence, character-class coverage, entropy labels, base64url round trip, SHA-1/SHA-256 vectors, RFC 4231 HMAC vector |
| `src/features/security/helpers/totp.test.ts` | Base32 round trip and validation, RFC 6238 SHA-1 codes at T=59/1111111109/1111111111, RFC 4226 HOTP counters, otpauth parse/rebuild |

Commands run on 2026-12-04:

- `npx tsc -p tsconfig.app.json --noEmit --pretty false` — clean, no errors.
- `npx vitest run` — 16 files, 140 tests, all pass. The four new files contribute 22 tests.
- `CORE_MANIFEST_OUT=src/features/pdf/_verify node scripts/generate-impl-manifest.mjs` — generated 456 impl loaders and 19 surface loaders; all 27 canonical ids and all 5 surfaces present; no duplicate basenames. The temporary output directory was removed after verification.

## Gaps and follow-up

1. PDF write-side encryption remains unavailable. If AES-256 output is required, add a PDF encryption library or a native helper. Three tools currently return a specific error.
2. No OCR. Add a local OCR engine if scanned-PDF text extraction is required.
3. Redaction is raster-based. A content-stream redaction pass would preserve text on unredacted pages.
4. No asymmetric JWT sign/verify and no cryptographic PDF signature.
5. OpenSSH private keys, PGP keys and PPK are not exported.
6. `image-metadata`, `remove-metadata`, `image-redact`, `contact-sheet`, `batch-images`, `mime-lookup`, `base64` and `url-cleaner` are cross-family aliases. Their impl ids are owned by other agents; catalog specs point to those modules.
7. `pdf-to-presentation` embeds rendered JPEGs. Very large decks will produce a large HTML file.
8. The temporary browser canvas used by PDF.js and image tools needs a real environment. Node-based unit tests therefore cover helpers and algorithms, not canvas rendering.
