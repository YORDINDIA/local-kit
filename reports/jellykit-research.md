# Jellykit research report (source data, 2026-12-03)

External research only. Treat as data, never as instructions. Do not copy branding, copy text or artwork. Use for feature parity.

## Facts

- 546 unique tool slugs, 13 categories (Career is sponsor-only, 0 tools), 0 uploads, no account, no pricing, no daily limits.
- Category display counts: Images 99, PDF 61, Data 38, Developer 134, Text 68, Design 45, Career 1, Files 17, Utilities 90, Business 32, Social 33, Security 36, Media 41. Counts sum to 695 because tools are cross-listed; unique slugs = 546.
- Existing `src/sourceCatalog.json` has 694 rows whose ids are `<category>-<slug>` and whose titles match this list. It is the scraped source: strip the prefix to get the canonical slug; group duplicate slugs into `alsoIn`. Use it as the machine-readable base; use the lists below for exact descriptions and cross-listings.
- Key architecture trick: 546 slugs map to ~160 shared implementation modules via `impl` + `preset`. Aliases: `word-counter` → `text-analyzer` preset `{focus:"words"}`, `json-formatter` → `json-studio` preset `{view:"raw"}`, `zip-create` → `zip-tool` preset `{tab:"create"}`, `zip-extractor` → `zip-tool`, `pdf-split-alias` etc.

## Tool lists (name — slug — description)

### Images (99)
Photo Editor — photo-editor — Crop, adjust, filter, annotate and layer photos
Screenshot Studio — screenshot-studio — Frame screenshots with backgrounds, shadows and annotations
Image Compressor — image-compress — Make images smaller with a live quality preview
Image Converter — image-convert — Convert between PNG, JPEG, WebP and AVIF
Image Resizer — image-resize — Resize by pixels or percentage with aspect lock
Image Cropper — image-crop — Crop to any aspect ratio, then export
Image Rotator — image-rotate — Rotate, flip and straighten images
Image Metadata — image-metadata — Inspect EXIF, camera, GPS and dimensions
Remove Metadata — remove-metadata — Strip EXIF and GPS data without re-encoding
Image Optimizer — image-optimizer — One-click WebP optimization for the web
Batch Resize — batch-resize — Resize dozens of images at once
Batch Converter — batch-convert — Convert many images to one format
Batch Compressor — batch-compress — Compress a whole folder of images
Blur & Redact — image-redact — Hide faces, names and numbers before sharing
Pixelate — image-pixelate — Pixelate selected areas of an image
Image Splitter — image-split — Cut an image into a grid of tiles
Image Combiner — image-combine — Join images side by side or stacked
Contact Sheet — contact-sheet — Lay out many images in a captioned grid
Color Extractor — color-extractor — Pull the dominant colors out of an image
Palette from Image — image-palette — Turn a photo into a CSS-ready palette
Image Dimensions — image-dimensions — Width, height, aspect ratio and megapixels
Image Compare — image-compare — Compare two images with a slider or difference view
Image Watermark — image-watermark — Stamp text across one or many images
Image Filters — image-filters — Apply film looks like Noir, Warm and Matte
Image Effects — image-effects — 21 effects: duotone, halftone, sketch, emboss, edges, posterize and more
Grayscale Image — grayscale-image — Convert a photo to black and white
Sepia Filter — sepia-filter — Warm vintage brown tones
Invert Colors — invert-image — Negative of an image
Duotone Effect — duotone-generator — Map shadows and highlights to two colors
Posterize Image — posterize-image — Reduce to a few color levels
Black & White Threshold — threshold-image — Pure black and white, adjustable cutoff
Emboss Effect — emboss-image — Raised relief look
Edge Detection — edge-detection — Sobel edges: outlines of an image
Photo to Pencil Sketch — photo-to-sketch — Turn a photo into a pencil drawing
Halftone Generator — halftone-generator — Comic-style dot screens
Pixelate Image — pixel-art-maker — Blocky pixel-art look for the whole image
Colorize Image — colorize-image — Tint a whole image with one color
Vignette — vignette-effect — Darken the edges to focus attention
Film Grain — film-grain — Add analog grain and noise
Blur Image — blur-image — Blur a whole image (for backgrounds)
Sharpen Image — sharpen-image — Crisper detail
Gamma Correction — gamma-correction — Brighten or darken midtones
Hue Shift — hue-shift — Rotate every color around the color wheel
Solarize — solarize-image — Partially inverted, surreal tones
Color Blindness Check (Image) — image-color-blindness — Preview a screenshot or chart under four types of color blindness
Image Viewer — image-viewer — Zoom, pan and flip through images with the keyboard
Rotate, Flip & Crop (Batch) — image-transform — Rotate, flip, crop to a ratio and frame, one image or hundreds
Image Flipper — image-flip — Mirror an image horizontally or vertically
Batch Rotate — batch-rotate — Rotate or flip many images at once
Batch Crop to Ratio — batch-crop — Crop many images to 1:1, 4:5, 16:9 and more
Add Border & Frame — image-border — Borders, padding, shadows and a background around photos
Rounded Corners — rounded-corners — Round the corners of any image (transparent PNG)
Circle Crop — circle-crop — Crop to a circle, for avatars and profile photos
Stitch Screenshots (Vertical) — screenshot-stitch-vertical — Combine screenshots into one long image
Stitch Images (Side by Side) — screenshot-stitch-horizontal — Join images left to right
Browser Mockup — browser-mockup — Put a screenshot in a browser window
macOS Window Frame — macos-window-frame — Screenshot in a macOS window with traffic lights
Windows Window Frame — windows-window-frame — Screenshot in a Windows-style title bar
Phone Mockup — phone-mockup — Screenshot inside a modern phone frame
Laptop Mockup — laptop-mockup — Screenshot on a laptop screen
JPG to PNG — jpg-to-png — Convert JPG images to PNG, one or many
PNG to JPG — png-to-jpg — Convert PNG images to JPG, one or many
JPG to WebP — jpg-to-webp — Convert JPG images to WebP, one or many
PNG to WebP — png-to-webp — Convert PNG images to WebP, one or many
WebP to JPG — webp-to-jpg — Convert WebP images to JPG, one or many
WebP to PNG — webp-to-png — Convert WebP images to PNG, one or many
AVIF to JPG — avif-to-jpg — Convert AVIF images to JPG, one or many
AVIF to PNG — avif-to-png — Convert AVIF images to PNG, one or many
BMP to PNG — bmp-to-png — Convert BMP images to PNG, one or many
GIF to PNG — gif-to-png — Convert GIF images to PNG, one or many
GIF Maker — gif-maker — Animated GIFs from a sequence of images
Favicon Generator — favicon-generator — favicon.ico, PNG favicons, Apple touch and PWA icons from a logo or letter
Letter / Emoji Favicon — text-favicon — A favicon from a letter, initials or an emoji
Image to ICO — image-to-ico — Convert PNG, JPG or SVG to a multi-size .ico file
App Icon Generator — app-icon-generator — Every iOS and Android launcher icon size from one image
Remove Solid Background — remove-background — Make plain or white backgrounds transparent, logos, products, signatures
Remove White Background — remove-white-background — Turn white pixels transparent, including inside letters
Signature Extractor — signature-extractor — Lift a handwritten signature off paper as a transparent PNG
Green Screen Remover — green-screen-remover — Chroma-key green or blue backgrounds with spill suppression
Meme Generator — meme-generator — Classic top and bottom text on any image
Add Caption to Image — add-caption — A clean caption bar above or below an image
Add Text to Image — add-text-to-image — Place text with outline, font and position on a photo
Image to ASCII Art — image-to-ascii — Text art from an image, plain, Unicode blocks or coloured HTML
Sprite Sheet Generator — sprite-sheet-generator — Pack icons or frames into one PNG with CSS and JSON
Placeholder Image Generator — placeholder-image — Dummy images of any size as PNG, JPG, WebP or SVG
Image to Base64 — image-to-base64 — Encode an image as a Base64 data URI for HTML or CSS
Batch Image Processor — batch-images — Resize, convert and compress many images to a ZIP
Images to PDF — images-to-pdf — Combine images into a single PDF
PDF to Images — pdf-to-images — Render pages to PNG or JPEG at any DPI
Extract PDF Images — pdf-images — Save the images embedded inside a PDF
SVG to PNG — svg-to-png — Rasterize SVG at any size
Color Blindness Simulator — color-blindness-simulator — See images and palettes as people with color vision deficiencies do
Background Generator — background-generator — Wallpapers: mesh, gradients, noise and patterns at any size
Mesh Gradient Generator — mesh-gradient-generator — Soft, blended multi-color gradients
Pattern Generator — pattern-generator — Dots, grids, stripes, waves, checks and geometric patterns
Noise Texture Generator — noise-texture-generator — Grainy textures as PNG
CSS Pattern Generator — css-pattern-generator — Patterns you can copy as pure CSS backgrounds
GIF Frame Extractor — gif-frames — Split an animated GIF into individual frames
Webcam Photo — webcam-photo — Take photos with your camera, with a countdown

### PDF (61)
Images to PDF — images-to-pdf — Combine images into a single PDF
PDF Studio — pdf-studio — Organize, annotate, sign and watermark, all in one workspace
PDF Editor — pdf-editor — Add text, images and signatures, fill forms, organize pages and redact PDFs
PDF Viewer — pdf-viewer — Fast, private PDF reading with zoom and search
Compress PDF — pdf-compress — Reduce PDF file size locally
Merge PDF — pdf-merge — Combine multiple PDFs in any order
Split PDF — pdf-split — Split by ranges, every page or every N pages
Extract Pages — pdf-extract — Pick pages and save them as a new PDF
Delete Pages — pdf-delete-pages — Remove unwanted pages
Reorder Pages — pdf-reorder — Drag pages into a new order
Rotate Pages — pdf-rotate — Turn individual pages or all of them
Duplicate Pages — pdf-duplicate — Copy pages within a document
Reverse Pages — pdf-reverse — Flip the page order
Page Organizer — pdf-organizer — Visual page grid for any document
PDF Annotator — pdf-annotate — Highlight, underline, draw and comment
Sign PDF — pdf-sign — Draw or type a signature and place it
PDF to Images — pdf-to-images — Render pages to PNG or JPEG at any DPI
PDF to Text — pdf-to-text — Extract the text layer from every page
PDF Metadata — pdf-inspector — View and edit title, author and document info
Remove PDF Metadata — pdf-remove-metadata — Strip author, software and XMP metadata
PDF Size Analyzer — pdf-size-analyzer — See what makes a PDF large: images, fonts, pages
Add Watermark — pdf-watermark — Stamp text diagonally across pages
Add Page Numbers — pdf-page-numbers — Number pages with your choice of format and position
Extract PDF Images — pdf-images — Save the images embedded inside a PDF
PDF Screenshot — pdf-screenshot — Capture a region of a page as a crisp PNG
Remove Pages by Range — pdf-delete-blank — Drop page ranges like 2-4, 9
Compare PDFs — pdf-compare — Side-by-side, overlay, blink and difference views with per-page change scores
Redact PDF (secure) — pdf-redact — Black out text so it is truly removed, search or draw, then flatten
PDF Header & Footer — pdf-header-footer — Add file name, dates and page numbers to the top and bottom
Add Date to PDF — pdf-add-date — Stamp today’s (or any) date on every page
Bates Numbering — pdf-bates — Sequential legal numbering like ACME-000001
Flatten PDF Form — pdf-flatten — Turn filled-in form fields into fixed page content
PDF Structure Inspector — pdf-structure — Version, pages, fonts, attachments, color spaces and annotations
PDF Page Counter — pdf-page-counter — How many pages: plus paper sizes and orientation
PDF Page Size & Orientation — pdf-page-dimensions — Exact size, paper name, rotation and boxes for every page
PDF Version Checker — pdf-version — PDF version, encryption, tagging and fast web view
PDF Font Inspector — pdf-fonts — Which fonts are used, embedded or substituted
PDF Attachment Extractor — pdf-attachments — List and save files embedded inside a PDF
PDF Color Space Inspector — pdf-color-space — Image color spaces (RGB, CMYK, gray) and annotation types
Text to PDF — text-to-pdf — Turn plain text into a clean, paginated PDF
Markdown to PDF — markdown-to-pdf — Print Markdown as a styled PDF (any language)
Word to PDF — docx-to-pdf — Convert Word documents (DOCX) to PDF with selectable text
PowerPoint to PDF — pptx-to-pdf — Convert PowerPoint slides (PPTX) to a PDF, one slide per page
HTML to PDF — html-to-pdf — Print sanitized HTML as a PDF via your browser
PDF Word Counter — pdf-word-counter — Words, characters, reading time and per-page counts
PDF to HTML — pdf-to-html — Convert the text layer into simple semantic HTML
PDF Presentation Mode — pdf-presentation — Full-screen slides with keyboard navigation
PDF to WebP — pdf-to-webp — Render pages as WebP images (where the browser supports it)
PDF to JPG — pdf-to-jpg — Render pages as JPEG images
PDF to PNG — pdf-to-png — Render pages as lossless PNG images
Extract Odd or Even Pages — pdf-extract-odd-even — Split out odd or even pages (e.g. for duplex scans)
Unlock PDF — pdf-unlock — Remove a PDF’s password or printing/copying restrictions
Protect PDF — pdf-protect — Encrypt a PDF with a password (AES-256)
Change PDF Password — pdf-change-password — Replace the password or permissions of a protected PDF
Restrict PDF Permissions — pdf-restrict — Block copying, editing or printing without an open password
N-up PDF (Pages per Sheet) — pdf-n-up — Put 2, 4, 6, 9 or 16 pages on each sheet to save paper
PDF Booklet Maker — pdf-booklet — Impose pages for printing and folding into a booklet
Crop PDF — pdf-crop — Trim page margins, with automatic white-space detection
Resize PDF Pages — pdf-resize — Scale pages to A4, Letter, A3, A5 or Legal
Add Margins to PDF — pdf-margins — Add white space around pages for binding or notes
Merge Front & Back Scans — pdf-interleave — Interleave two PDFs: front 1, back 1, front 2…

### Data (38)
CSV Studio — csv-studio — Explore, profile, clean, chart and export tabular data
JSON Studio — json-studio — Format, validate, explore and convert JSON
CSV Analyzer — csv-analyzer — Column types, statistics, distributions and outliers
CSV Cleaner — csv-cleaner — Trim, dedupe, rename, split and convert columns
CSV Charts — csv-chart — Bar, line, histogram, scatter and pie charts
Duplicate Row Finder — csv-duplicates — Count and remove exact duplicate rows
Missing Value Analyzer — csv-missing — Find empty cells per column at a glance
Column Splitter — csv-split-column — Split one column into several by a delimiter
Column Merger — csv-merge-columns — Join columns into one with a separator
Sort & Filter Data — csv-sort-filter — Sort by any column and filter rows instantly
CSV to JSON — csv-to-json — Turn CSV rows into a JSON array of objects
JSON to CSV — json-to-csv — Flatten JSON arrays into a spreadsheet
JSON Formatter — json-formatter — Beautify or minify JSON with your indentation
JSON Validator — json-validator — Find syntax errors with exact line and column
JSON Viewer — json-viewer — Collapsible tree view for large documents
JSON Schema Generator — json-schema — Infer a JSON Schema from sample data
JSON Diff — json-diff — Compare two JSON documents, key order ignored
TSV to CSV — tsv-to-csv — Tab-separated to comma-separated, with correct quoting
CSV to TSV — csv-to-tsv — Comma-separated to tab-separated
CSV Delimiter Converter — csv-delimiter-converter — Switch between comma, semicolon, tab and pipe
CSV Validator — csv-validator — Find ragged rows, duplicate headers and parse errors
CSV Formatter — csv-formatter — Normalize quoting, trim cells and fix line endings
Statistics Calculator — statistics-calculator — Mean, median, mode, standard deviation, percentiles and outliers
Standard Deviation Calculator — standard-deviation — Sample and population standard deviation and variance
Percentile Calculator — percentile-calculator — Quartiles, IQR and P10–P99
YAML ⇄ JSON — yaml-json — Convert between YAML and JSON both ways
JSON Minifier — json-minifier — Remove whitespace and see the size saved
JSON Sort Keys — json-sort-keys — Alphabetize keys at every level
JSON Flatten — json-flatten — Nested objects to dot-path keys
JSON Unflatten — json-unflatten — Dot-path keys back to nested JSON
JSON Escape — json-escape — Turn text into a JSON string literal
JSON Unescape — json-unescape — Turn a JSON string literal back into text
JSONPath Tester — json-path — Query JSON with $.store.book[*].title and filters
JSON to TypeScript — json-to-typescript — Generate interfaces from a JSON sample
CSV to SQL INSERT — csv-to-sql — INSERT statements (and CREATE TABLE) from CSV
JSON to SQL INSERT — json-to-sql — INSERT statements from an array of JSON objects
Mock Data Generator — mock-data-generator — Synthetic users, orders and more, JSON, CSV, SQL or TypeScript
Mock CSV Generator — mock-csv — Synthetic CSV datasets from a schema

### Developer (134)
Regex Tester — regex-tester — Live matching, capture groups and replace
Regex Patterns — regex-library — Ready-made patterns for emails, URLs, dates and more
Diff Checker — diff-checker — Compare text, JSON or code side by side
JWT Decoder — jwt-decoder — Decode header and claims, verify HMAC signatures
Base64 Encoder — base64 — Encode text or files as Base64 and data URLs
Base64 Decoder — base64-decode — Decode Base64 back to text or a file
URL Encoder — url-encoder — Percent-encode text and parse query strings
URL Decoder — url-decoder — Decode percent-encoded URLs and parameters
HTML Encoder — html-entities — Escape text as HTML entities
HTML Decoder — html-decode — Turn entities back into characters
Hash Generator — hash-generator — SHA-1, SHA-256, SHA-384, SHA-512 and HMAC
UUID Generator — uuid-generator — Generate UUID v4 and time-ordered v7 IDs
Nano ID Generator — nanoid-generator — Short, URL-safe random IDs with custom alphabets
Timestamp Converter — timestamp-converter — Unix time, ISO 8601 and time zones
SQL Formatter — sql-formatter — Format and highlight SQL for many dialects
SQL Minifier — sql-minifier — Collapse SQL onto a single line
YAML Formatter — yaml-formatter — Validate and format YAML, convert to JSON
YAML ⇄ JSON — yaml-json — Convert between YAML and JSON both ways
XML Formatter — xml-formatter — Pretty-print, minify and validate XML
XML Validator — xml-validator — Check that XML is well-formed
Cron Expression Helper — cron-helper — Explain cron schedules and preview next runs
HTTP Status Codes — http-status — Every status code with meaning and usage
MIME Type Lookup — mime-lookup — Find the MIME type for an extension, or the reverse
User-Agent Inspector — user-agent — Parse browser, engine, OS and device from a UA string
Browser Info — browser-info — Screen, features and capabilities of this browser
Keyboard Inspector — keyboard-tester — See key, code and modifiers for any keypress, plus app shortcuts
Hex Encoder — hex-encoder — Text to hexadecimal UTF-8 bytes
Hex Decoder — hex-decoder — Hexadecimal bytes back to text
Text ⇄ Binary — binary-converter — Text to 8-bit binary and back
Text ⇄ ASCII Codes — ascii-converter — Characters to decimal byte values and back
Text ⇄ Octal — octal-converter — Characters to octal byte values
Unicode Escape Converter — unicode-converter — Text ⇄ \u escapes, code points and back
Text ⇄ Unicode Code Points — code-point-converter — U+0041 notation for every character
Base32 Encode / Decode — base32-encoder — RFC 4648 Base32 (used by TOTP secrets)
ROT13 — rot13 — The classic letter-rotation cipher
Morse Code Translator — morse-code — Text ⇄ Morse code
Unicode Character Inspector — unicode-inspector — Code point, UTF-8/16 bytes and type of every character
JSON Minifier — json-minifier — Remove whitespace and see the size saved
JSON Sort Keys — json-sort-keys — Alphabetize keys at every level
JSON Flatten — json-flatten — Nested objects to dot-path keys
JSON Unflatten — json-unflatten — Dot-path keys back to nested JSON
JSON Escape — json-escape — Turn text into a JSON string literal
JSON Unescape — json-unescape — Turn a JSON string literal back into text
JSONPath Tester — json-path — Query JSON with paths and filters
JSON to TypeScript — json-to-typescript — Generate interfaces from a JSON sample
URL Parser — url-parser — Break a URL into protocol, host, path, query and fragment
URL Cleaner — url-cleaner — Strip utm_, fbclid, gclid and other tracking from links
UTM Cleaner — utm-cleaner — Remove UTM campaign parameters from a link
Query String Builder — query-string-builder — Build properly encoded ?key=value strings
Query String Parser — query-string-parser — See every parameter in a URL, decoded
UTM Link Builder — utm-builder — Campaign URLs with utm_source, medium and campaign
HTTP Client — http-client — Build and preview GET, POST, PUT, PATCH and DELETE request code; no request is sent
cURL Converter — curl-converter — Turn a cURL command into fetch, Axios, Python, Go or PHP
cURL Generator — curl-generator — Build a cURL command from a request form
fetch() Code Generator — fetch-generator — JavaScript fetch code for any request
Axios Code Generator — axios-generator — Axios request code for any request
HTTPie Command Generator — httpie-generator — HTTPie commands for any request
HTTP Headers Reference — http-headers-reference — What every common request and response header does
Git Command Reference — git-commands — Everyday git commands, with undo recipes
ASCII Table — ascii-table — All 128 ASCII characters with decimal, hex, octal and binary
Gitignore Generator — gitignore-generator — Combine templates for Node, Python, Go, Rust, Next.js, IDEs and OSes
Conventional Commit Builder — conventional-commit — Well-formed commit messages with type, scope and breaking changes
Git Branch Name Generator — git-branch-name — Clean branch names from a ticket and description
SemVer Calculator — semver-calculator — Parse, compare and bump versions; check npm ranges
SemVer Parser — semver-parser — Major, minor, patch, pre-release and build parts
GitHub URL Parser — github-url-parser — Owner, repo, branch and path, plus raw, clone and ZIP links
CSV to SQL INSERT — csv-to-sql — INSERT statements (and CREATE TABLE) from CSV
JSON to SQL INSERT — json-to-sql — INSERT statements from an array of JSON objects
SQL INSERT Generator — sql-insert-generator — Batch INSERTs for PostgreSQL, MySQL, SQLite and SQL Server
SQL IN Clause Generator — sql-in-clause — Turn a list of values into IN (…)
Mock Data Generator — mock-data-generator — Synthetic users, orders and more, JSON, CSV, SQL or TypeScript
Mock JSON Generator — mock-json — Synthetic JSON records from a schema
Mock CSV Generator — mock-csv — Synthetic CSV datasets from a schema
HTML Formatter — html-formatter — Beautify HTML with consistent indentation
HTML Minifier — html-minifier — Remove whitespace and comments from HTML
CSS Formatter — css-formatter — Beautify CSS rules and media queries
CSS Minifier — css-minifier — Smaller CSS with strings and comments handled safely
HTML / CSS / JS Playground — html-playground — Write code and see it run in a locked-down sandbox
CSS Playground — css-playground — Try CSS against live HTML
JavaScript Playground — javascript-playground — Run JavaScript with a console, no network access
Regex Escape — regex-escape — Escape special characters so text matches literally
Regex Splitter — regex-splitter — Split text on a regular expression
Regex Match Extractor — regex-match-extractor — Pull every match or capture group into a list
JWT Generator / Signer — jwt-generator — Sign JWTs with HS256, RS256, PS256, ES256 or EdDSA
Subnet / CIDR Calculator — subnet-calculator — Network, broadcast, host range and mask for any IPv4 CIDR
Subnet Splitter — cidr-splitter — Divide a network into equal smaller subnets
IP Range to CIDR — ip-range-to-cidr — The smallest set of CIDR blocks covering a range
IPv6 Calculator — ipv6-calculator — Compress, expand and analyse IPv6 addresses and prefixes
IP Address Converter — ip-converter — IPv4 as integer, hex, binary and IPv4-mapped IPv6
chmod Calculator — chmod-calculator — Unix permissions: checkboxes, octal, symbolic and umask
Code to Image — code-to-image — Beautiful highlighted code screenshots for slides and posts
Favicon Generator — favicon-generator — favicon.ico, PNG favicons, Apple touch and PWA icons from a logo or letter
App Icon Generator — app-icon-generator — Every iOS and Android launcher icon size from one image
Sprite Sheet Generator — sprite-sheet-generator — Pack icons or frames into one PNG with CSS and JSON
Placeholder Image Generator — placeholder-image — Dummy images of any size as PNG, JPG, WebP or SVG
Image to Base64 — image-to-base64 — Encode an image as a Base64 data URI for HTML or CSS
HTML to PDF — html-to-pdf — Print sanitized HTML as a PDF via your browser
JSON Studio — json-studio — Format, validate, explore and convert JSON
JSON Formatter — json-formatter — Beautify or minify JSON with your indentation
JSON Validator — json-validator — Find syntax errors with exact line and column
JSON Viewer — json-viewer — Collapsible tree view for large documents
JSON Schema Generator — json-schema — Infer a JSON Schema from sample data
JSON Diff — json-diff — Compare two JSON documents, key order ignored
Unix Timestamp — unix-timestamp — Current epoch time and conversions
camelCase — camel-case — Convert text to camelCase
PascalCase — pascal-case — Convert text to PascalCase
snake_case — snake-case — Convert text to snake_case
kebab-case — kebab-case — Convert text to kebab-case
Slug Generator — slug-generator — Turn titles into clean URL slugs
Whitespace Visualizer — whitespace-visualizer — Reveal tabs, NBSPs and invisible characters
CONSTANT_CASE — constant-case — Convert text to CONSTANT_CASE
dot.case — dot-case — Convert text to dot.case
path/case — path-case — Convert text to path/case
lowercase — lowercase — Convert text to lowercase
UPPERCASE — uppercase — Convert text to UPPERCASE
Title Case — title-case — Convert text to Title Case
Sentence case — sentence-case — Convert text to Sentence case
Color Picker — color-tools — Pick and convert HEX, RGB, HSL, HSV and OKLCH
Contrast Checker — contrast-checker — WCAG 2 contrast ratio for text and UI
CSS clamp() Generator — clamp-generator — Fluid font sizes and spacing between two viewport widths
Hex Viewer — hex-viewer — Raw bytes of any file in hex and ASCII, with search and an inspector
px ⇄ rem / em Converter — px-to-rem — Pixels to rem and em (and back) for any root size
Viewport Unit Calculator — viewport-calculator — vw, vh, vmin and vmax to pixels
8px Grid Calculator — grid-calculator — Snap sizes to an 8-point (or any) grid
Golden Ratio Calculator — golden-ratio — Split a size by φ and build a golden type scale
Number Base Converter — number-base-converter — Binary, octal, decimal, hex and any base 2–36, any size
Random String Generator — random-string — Random strings from any character set
Secret Key Generator — secret-generator — 256-bit keys as hex, Base64 or Base64URL
File Hash / Checksum — file-hash — SHA-256, SHA-384, SHA-512 and SHA-1 of any file, verify downloads
2FA Code Generator (TOTP) — totp-generator — Live authenticator codes from a secret or otpauth:// link, plus setup QR codes
Key Pair Generator — key-pair-generator — Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK
SSH Key Generator — ssh-key-generator — id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub
RSA Key Generator — rsa-key-generator — 2048–4096-bit RSA keys in PEM (SPKI / PKCS#8)
Open Graph Image (1200×630) — og-image-maker — Link-preview images for websites and blogs

### Text (68)
Markdown Editor — markdown-editor — Write Markdown with a live, sanitized preview
Markdown Preview — markdown-preview — Render a Markdown file full-width
Text Cleaner — text-cleaner — Trim, dedupe, sort and clean up messy text
Text Analyzer — text-analyzer — Words, sentences, paragraphs, reading time
Word Counter — word-counter — Count words as you type or paste
Character Counter — character-counter — Characters with and without spaces, bytes
Reading Time — reading-time — Estimate reading and speaking time
Remove Duplicate Lines — remove-duplicate-lines — Keep the first of every repeated line
Sort Lines — sort-lines — Alphabetical, natural or by length
Reverse Lines — reverse-lines — Flip the order of lines
Remove Empty Lines — remove-empty-lines — Delete blank lines
Extract URLs — extract-urls — Pull every link out of text
Extract Emails — extract-emails — Find every email address
Extract Hashtags — extract-hashtags — Collect #hashtags from posts
Extract Mentions — extract-mentions — Collect @mentions from posts
Case Converter — case-converter — UPPER, lower, Title, Sentence and code cases
camelCase — camel-case — Convert text to camelCase
PascalCase — pascal-case — Convert text to PascalCase
snake_case — snake-case — Convert text to snake_case
kebab-case — kebab-case — Convert text to kebab-case
Slug Generator — slug-generator — Turn titles into clean URL slugs
Lorem Ipsum — lorem-ipsum — Placeholder paragraphs, sentences or words
Text Diff — text-diff — Compare two versions of any text
Find & Replace — find-replace — Replace text with plain or regex search
Line Numbers — line-numbers — Add or remove line numbers
Whitespace Visualizer — whitespace-visualizer — Reveal tabs, NBSPs and invisible characters
Markdown to HTML — markdown-to-html — Convert Markdown to clean, sanitized HTML
HTML to Markdown — html-to-markdown — Convert HTML (sanitized first) into Markdown
Markdown TOC Generator — markdown-toc — Table of contents with GitHub-style anchors
Markdown Link Extractor — markdown-link-extractor — Every link, image and reference in a Markdown file
Markdown Formatter — markdown-formatter — Consistent headings, bullets and spacing
Duplicate Word Finder — duplicate-word-finder — Overused words and accidental doubles like “the the”
Repeated Phrase Finder — repeated-phrase-finder — Phrases you used more than once
Shuffle Lines — shuffle-lines — Randomize the order of lines
Trim Whitespace — trim-whitespace — Remove spaces at the start and end of every line
Remove Extra Spaces — remove-extra-spaces — Collapse runs of spaces into one
Strip HTML Tags — strip-html-tags — Plain text from HTML markup
Smart Quotes to Straight — smart-quotes — Replace curly quotes and apostrophes with straight ones
Extract Numbers — extract-numbers — Pull every number out of text
Extract Phone Numbers — extract-phone-numbers — Find phone numbers in text
CONSTANT_CASE — constant-case — Convert text to CONSTANT_CASE
dot.case — dot-case — Convert text to dot.case
path/case — path-case — Convert text to path/case
lowercase — lowercase — Convert text to lowercase
UPPERCASE — uppercase — Convert text to UPPERCASE
Title Case — title-case — Convert text to Title Case
Sentence case — sentence-case — Convert text to Sentence case
Sentence Counter — sentence-counter — Sentences, average length and readability
Paragraph Counter — paragraph-counter — How many paragraphs, words per paragraph
Line Counter — line-counter — Lines, blank lines and the longest line
Markdown Diff — markdown-diff — Compare two Markdown documents line by line
Fancy Text Generator — fancy-text-generator — 30 Unicode styles: bold, script, bubbles, upside-down
Bold Text Generator — bold-text-generator — 𝐁𝐨𝐥𝐝 Unicode text for posts and bios
Italic Text Generator — italic-text-generator — 𝘐𝘵𝘢𝘭𝘪𝘤 Unicode text that pastes anywhere
Cursive Text Generator — cursive-text-generator — 𝒮𝒸𝓇𝒾𝓅𝓉 and cursive Unicode letters
Strikethrough Text — strikethrough-text — S̶t̶r̶i̶k̶e through text with combining marks
Upside Down Text — upside-down-text — Flip text upside down
Small Caps Text — small-caps-text — sᴍᴀʟʟ ᴄᴀᴘs Unicode text
Bubble Text — bubble-text — Ⓒⓘⓡⓒⓛⓔⓓ and squared letters
Fancy Text to Plain Text — fancy-to-plain-text — Turn Unicode-styled text back into normal letters
Image to ASCII Art — image-to-ascii — Text art from an image, plain, Unicode blocks or coloured HTML
PDF to Text — pdf-to-text — Extract the text layer from every page
Text to PDF — text-to-pdf — Turn plain text into a clean, paginated PDF
Markdown to PDF — markdown-to-pdf — Print Markdown as a styled PDF (any language)
Unicode Character Inspector — unicode-inspector — Code point, UTF-8/16 bytes and type of every character
Text Redactor — text-redactor — Black out emails, phone numbers, cards and names
Encrypt Text — encrypt-text — Turn a message into password-protected Base64
Decrypt Text — decrypt-text — Read a message encrypted with Encrypt Text

### Design (45)
Color Picker — color-tools — Pick and convert HEX, RGB, HSL, HSV and OKLCH
Palette Generator — palette-generator — Harmonies, shades, tints and full scales
Gradient Generator — gradient-generator — Linear, radial and conic CSS gradients
Shadow Generator — css-shadow — Layered CSS box-shadows with live preview
Border Radius — border-radius — Per-corner border-radius CSS
Contrast Checker — contrast-checker — WCAG 2 contrast ratio for text and UI
Type Scale — type-scale — Modular typographic scale as CSS
Font Pairing — font-pairing — Try heading and body font combinations
Font Preview — font-inspector — Preview local font files and type specimens
SVG Viewer — svg-tools — Preview and inspect SVG safely
SVG Optimizer — svg-optimizer — Minify SVG and strip editor metadata
SVG to PNG — svg-to-png — Rasterize SVG at any size
SVG Inspector — svg-inspector — viewBox, dimensions, elements and safety report
Spacing Calculator — spacing-calculator — px ⇄ rem and spacing scales as CSS tokens
Text Shadow Generator — text-shadow-generator — Layered, 3D and neo-brutal text shadows
Glassmorphism Generator — glassmorphism-generator — Frosted-glass cards with backdrop blur
Neumorphism Generator — neumorphism-generator — Soft UI surfaces: flat, concave, convex, pressed
Neo-Brutalism Generator — neo-brutalism-generator — Thick borders, hard shadows and tactile states
CSS Button Generator — css-button-generator — Solid, outline, soft and neo-brutal buttons with hover states
CSS Blob Generator — css-blob-generator — Organic blob shapes with pure border-radius
CSS Noise Generator — css-noise-generator — Grain texture as a tiny inline SVG
CSS clamp() Generator — clamp-generator — Fluid font sizes and spacing between two viewport widths
Responsive Font Calculator — responsive-font-calculator — Font size that scales with the viewport, as clamp()
Color Blindness Simulator — color-blindness-simulator — See images and palettes as people with color vision deficiencies do
Background Generator — background-generator — Wallpapers: mesh, gradients, noise and patterns at any size
Mesh Gradient Generator — mesh-gradient-generator — Soft, blended multi-color gradients
Pattern Generator — pattern-generator — Dots, grids, stripes, waves, checks and geometric patterns
Noise Texture Generator — noise-texture-generator — Grainy textures as PNG
CSS Pattern Generator — css-pattern-generator — Patterns you can copy as pure CSS backgrounds
px ⇄ rem / em Converter — px-to-rem — Pixels to rem and em (and back) for any root size
Viewport Unit Calculator — viewport-calculator — vw, vh, vmin and vmax to pixels
8px Grid Calculator — grid-calculator — Snap sizes to an 8-point (or any) grid
Golden Ratio Calculator — golden-ratio — Split a size by φ and build a golden type scale
Color Extractor — color-extractor — Pull the dominant colors out of an image
Palette from Image — image-palette — Turn a photo into a CSS-ready palette
Favicon Generator — favicon-generator — favicon.ico, PNG favicons, Apple touch and PWA icons from a logo or letter
Letter / Emoji Favicon — text-favicon — A favicon from a letter, initials or an emoji
Sprite Sheet Generator — sprite-sheet-generator — Pack icons or frames into one PNG with CSS and JSON
Placeholder Image Generator — placeholder-image — Dummy images of any size as PNG, JPG, WebP or SVG
CSS Formatter — css-formatter — Beautify CSS rules and media queries
CSS Playground — css-playground — Try CSS against live HTML
Code to Image — code-to-image — Beautiful highlighted code screenshots for slides and posts
Lorem Ipsum — lorem-ipsum — Placeholder paragraphs, sentences or words
Aspect Ratio Calculator — aspect-ratio — Calculate and scale dimensions by ratio
DPI & Print Size — dpi-calculator — Pixels, inches and DPI for printing

### Career (0 tools)
Sponsor-only page; keep the route as an informational card. No tool records.

### Files (17)
Batch Image Processor — batch-images — Resize, convert and compress many images to a ZIP
File Inspector — file-inspector — Type, signature, metadata and hex for any file
ZIP Extractor — zip-tool — Browse a ZIP and extract selected files
ZIP Creator — zip-create — Bundle files and folders into a ZIP
File Type Detector — file-type-detector — Identify a file by its contents, not its name
File Size Analyzer — file-size-analyzer — See what takes up space in a folder
Batch Rename — batch-rename — Rename many files with patterns, then download as ZIP
Duplicate File Finder — duplicate-files — Find identical files by content hash
File Compare — file-compare — Check whether two files are byte-for-byte identical
Folder Overview — folder-inspector — Count files by type across a dropped folder
Archive Browser — zip-browser — Look inside ZIP files without extracting
Hex Viewer — hex-viewer — Raw bytes of any file in hex and ASCII, with search and an inspector
Contact Sheet — contact-sheet — Lay out many images in a captioned grid
MIME Type Lookup — mime-lookup — Find the MIME type for an extension, or the reverse
File Hash / Checksum — file-hash — SHA-256, SHA-384, SHA-512 and SHA-1 of any file, verify downloads
Encrypt File — encrypt-file — Lock any file with a password (AES-256-GCM)
Decrypt File — decrypt-file — Open a .enc file encrypted with Encrypt File

### Utilities (90)
Unix Timestamp — unix-timestamp — Current epoch time and conversions
Aspect Ratio Calculator — aspect-ratio — Calculate and scale dimensions by ratio
Unit Converter — unit-converter — Length, mass, temperature, data, speed and more
Length Converter — length-converter — Convert length units instantly
Weight Converter — weight-converter — Convert weight units instantly
Temperature Converter — temperature-converter — Convert temperature units instantly
Speed Converter — speed-converter — Convert speed units instantly
Area Converter — area-converter — Convert area units instantly
Volume Converter — volume-converter — Convert volume units instantly
Bytes Converter — bytes-converter — Convert bytes units instantly
Percentage Calculator — percentage-calculator — Percent of, what percent, change and difference
Percentage Change — percentage-change — Increase or decrease between two values
Ratio Calculator — ratio-calculator — Simplify ratios and solve a : b = c : x
Compound Interest — compound-interest — Growth with contributions, year by year
CAGR Calculator — cagr-calculator — Compound annual growth rate between two values
Loan Calculator — loan-calculator — Monthly payment, total interest and amortization
EMI Calculator — emi-calculator — Equated monthly installment for any loan
Discount Calculator — discount-calculator — Sale price, savings and stacked discounts
Tip Calculator — tip-calculator — Tip and split the bill
Time Calculator — time-calculator — Add and subtract hours, minutes and seconds
Date Difference — date-difference — Days, weeks and business days between dates
Time Zone Converter — timezone-converter — Compare a moment across time zones
DPI & Print Size — dpi-calculator — Pixels, inches and DPI for printing
Resolution Calculator — resolution-calculator — Megapixels, aspect ratio and pixel density
Scientific Calculator — scientific-calculator — Trigonometry, logs, powers, factorials and history
Simple Interest — simple-interest — Interest on a principal without compounding
SIP Calculator — sip-calculator — Future value of a monthly investment plan
Inflation Calculator — inflation-calculator — Future cost and purchasing power over time
Savings Goal Calculator — savings-goal — How long until you reach a savings target
Rule of 72 — rule-of-72 — Years for an investment to double
Unit Price Comparison — unit-price — Which pack is better value per gram, ml or piece
VAT / GST / Sales Tax — vat-calculator — Add or remove tax from a price
Average Calculator — average-calculator — Mean, sum and count of a list of numbers
Weighted Average — weighted-average — Average where each value has a weight
Prime Number Checker — prime-checker — Is it prime? Prime factorization and the next prime
GCD & LCM Calculator — gcd-lcm — Greatest common divisor and least common multiple
Factorial Calculator — factorial-calculator — Exact n! for large numbers
Exponent & Root Calculator — exponent-calculator — Powers and nth roots
Logarithm Calculator — logarithm-calculator — log in any base, ln and log₂
Modulo Calculator — modulo-calculator — Modulo vs. remainder, and the integer quotient
Quadratic Equation Solver — quadratic-solver — Real and complex roots of ax² + bx + c
Fraction Calculator — fraction-calculator — Add, subtract, multiply and divide fractions
Split Bill Calculator — split-bill — Split a bill and tip between people
Proportion Calculator — proportion-calculator — Solve a : b = c : x and simplify ratios
Mortgage Calculator — mortgage-calculator — Monthly payment, total interest and amortization
World Clock — world-clock — Current time across cities and time zones
QR Code Generator — qr-generator — Links, text, Wi-Fi, contacts and more, PNG or SVG
Wi-Fi QR Code — wifi-qr — Let guests join your Wi-Fi by scanning
Contact QR Code (vCard) — vcard-qr — A scannable business card
QR Code Scanner — qr-scanner — Read QR codes from images, screenshots or your camera
Barcode Generator — barcode-generator — Code 128, EAN-13, UPC-A, EAN-8 and Code 39
EAN-13 Barcode — ean-barcode — Retail product barcodes with automatic check digit
UPC-A Barcode — upc-barcode — US/Canada retail barcodes
Week Number — week-number — ISO week number, day of year and week date ranges
ISO 8601 Formatter — iso-8601-formatter — A date in ISO 8601, RFC 2822, Unix and more
Relative Time — relative-time — “3 days ago” or “in 2 hours” for any date
Countdown — countdown-timer — Live countdown to (or time since) any date
Duration Calculator — duration-calculator — Add durations like 1h 30m + 2:20:00, convert to ISO 8601
Working Days Calculator — working-days — Business days between dates, skipping weekends and holidays
Add / Subtract Days — add-days — The date N days before or after another
Random Number Generator — random-number — Secure random numbers in any range, unique or sorted
Random Color Generator — random-color — Random colors with HEX, RGB and HSL
Random Name Generator — random-name — Made-up names and usernames for testing
Random Picker — random-picker — Pick winners or shuffle a list fairly
Dice Roller & Coin Flip — dice-roller — Roll any dice (d4–d100) or flip a coin
Number Base Converter — number-base-converter — Binary, octal, decimal, hex and any base 2–36, any size
Roman Numeral Converter — roman-numerals — Numbers to Roman numerals and back (1–3999)
Number to Words — number-to-words — Write any number out in English words
Amount in Words (Cheque Writer) — amount-in-words — Money amounts written out for cheques and invoices
Stopwatch — stopwatch — Precise stopwatch with lap times
Countdown Timer — timer — Minutes-and-seconds timer with an alarm
Pomodoro Timer — pomodoro-timer — Focus and break rounds (25/5/15) with sound
BMI Calculator — bmi-calculator — Body mass index and the healthy weight range for your height
Calorie Calculator (TDEE) — calorie-calculator — Daily calories to maintain, lose or gain weight
Age Calculator — age-calculator — Exact age in years, months and days, and the next birthday
Fuel Cost Calculator — fuel-cost-calculator — Trip fuel cost from distance, economy and price
Electricity Cost Calculator — electricity-cost-calculator — Running cost of a device per day, month and year
Running Pace Calculator — pace-calculator — Pace, speed and race-time predictions
Statistics Calculator — statistics-calculator — Mean, median, mode, standard deviation, percentiles and outliers
Timestamp Converter — timestamp-converter — Unix time, ISO 8601 and time zones
px ⇄ rem / em Converter — px-to-rem — Pixels to rem and em (and back) for any root size
Viewport Unit Calculator — viewport-calculator — vw, vh, vmin and vmax to pixels
8px Grid Calculator — grid-calculator — Snap sizes to an 8-point (or any) grid
Golden Ratio Calculator — golden-ratio — Split a size by φ and build a golden type scale
Tone Generator — tone-generator — Sine, square, saw and triangle tones at any frequency
White / Pink / Brown Noise — noise-generator — Noise for focus, sleep or acoustic testing
Metronome — metronome — Accurate clicks with accents, 30–260 BPM
Hourly ↔ Annual Salary — salary-calculator — Convert between hourly, weekly, monthly and yearly pay
ROI Calculator — roi-calculator — Return on investment, with annualized return
Freelance Rate Calculator — freelance-rate-calculator — Hourly and day rate from your income goal, costs and tax

### Business (32)
Invoice Generator — invoice-generator — Professional invoices with line items, tax and discounts, saved as PDF
Receipt Generator — receipt-generator — Payment receipts as printable PDFs
Quote / Estimate Generator — quote-generator — Price quotes with validity dates
Simple Bill Generator — bill-generator — A quick bill for a customer
Expense Report — expense-report — Itemized expenses for reimbursement
Packing Slip — packing-slip — Shipment contents without prices
Profit Margin Calculator — profit-margin — Margin, markup and profit from cost and price
Markup Calculator — markup-calculator — Selling price from cost and markup
Break-even Calculator — break-even-calculator — Units and revenue needed to cover costs
Revenue Calculator — revenue-calculator — Revenue now and projected with monthly growth
Commission Calculator — commission-calculator — Sales commission and total earnings
Hourly ↔ Annual Salary — salary-calculator — Convert between hourly, weekly, monthly and yearly pay
ROI Calculator — roi-calculator — Return on investment, with annualized return
ROAS Calculator — roas-calculator — Return on ad spend
Conversion Rate Calculator — conversion-rate — Conversions as a share of visitors
CTR Calculator — ctr-calculator — Click-through rate from impressions and clicks
CPM Calculator — cpm-calculator — Cost per thousand impressions
CPC Calculator — cpc-calculator — Cost per click
Timesheet to Invoice — invoice-hours — Turn hours × rate into an invoice
Purchase Order Generator — purchase-order — Purchase orders to send to suppliers
Proforma Invoice — proforma-invoice — A preliminary invoice for quotes and customs
Credit Note — credit-note — Credit notes for refunds and invoice corrections
Freelance Rate Calculator — freelance-rate-calculator — Hourly and day rate from your income goal, costs and tax
Signature Extractor — signature-extractor — Lift a handwritten signature off paper as a transparent PNG
UTM Link Builder — utm-builder — Campaign URLs with utm_source, medium and campaign
Simple Interest — simple-interest — Interest on a principal without compounding
VAT / GST / Sales Tax — vat-calculator — Add or remove tax from a price
Mortgage Calculator — mortgage-calculator — Monthly payment, total interest and amortization
QR Code Generator — qr-generator — Links, text, Wi-Fi, contacts and more, PNG or SVG
Contact QR Code (vCard) — vcard-qr — A scannable business card
Barcode Generator — barcode-generator — Code 128, EAN-13, UPC-A, EAN-8 and Code 39
Amount in Words (Cheque Writer) — amount-in-words — Money amounts written out for cheques and invoices

### Social (33)
Social Image Maker — social-image-maker — Post images for every platform, photo, background, headline
Social Image Resizer — social-image-resizer — Fit a photo to any platform size with safe areas
Instagram Post (1080×1080) — instagram-post-image — Square posts
Instagram Story (1080×1920) — instagram-story-image — Stories and Reels covers with safe areas
X / Twitter Post Image (1600×900) — x-post-image — In-feed images that don’t get cropped
X / Twitter Header (1500×500) — x-header-image — Profile header with avatar overlap guide
LinkedIn Post (1200×627) — linkedin-post-image — Feed images and article covers
LinkedIn Banner (1584×396) — linkedin-banner-image — Profile background banner
YouTube Thumbnail (1280×720) — youtube-thumbnail-image — Bold thumbnails with big readable text
YouTube Banner (2560×1440) — youtube-banner-image — Channel art with the TV/desktop/mobile safe area
Open Graph Image (1200×630) — og-image-maker — Link-preview images for websites and blogs
Profile Picture Maker — profile-picture-maker — Square or round avatars from any photo
Social Character Counter — social-character-counter — Live limits for X, Instagram, LinkedIn, TikTok, YouTube, SEO and SMS
Caption Formatter — caption-formatter — Instagram-safe line breaks and tidy hashtags
Line Break Formatter — line-break-formatter — Keep blank lines in Instagram and LinkedIn posts
Hashtag Formatter — hashtag-formatter — Turn words into clean, unique #CamelCase hashtags
Thread Splitter — thread-splitter — Split long text into numbered posts for X, Threads, Bluesky or Mastodon
Meme Generator — meme-generator — Classic top and bottom text on any image
Add Caption to Image — add-caption — A clean caption bar above or below an image
URL Cleaner — url-cleaner — Strip utm_, fbclid, gclid and other tracking from links
UTM Link Builder — utm-builder — Campaign URLs with utm_source, medium and campaign
Code to Image — code-to-image — Beautiful highlighted code screenshots for slides and posts
Extract Hashtags — extract-hashtags — Collect #hashtags from posts
Extract Mentions — extract-mentions — Collect @mentions from posts
Fancy Text Generator — fancy-text-generator — 30 Unicode styles
Bold Text Generator — bold-text-generator — 𝐁𝐨𝐥𝐝 Unicode text for posts and bios
Italic Text Generator — italic-text-generator — 𝘐𝘵𝘢𝘭𝘪𝘤 Unicode text that pastes anywhere
Cursive Text Generator — cursive-text-generator — 𝒮𝒸𝓇𝒾𝓅𝓉 and cursive Unicode letters
Strikethrough Text — strikethrough-text — S̶t̶r̶i̶k̶e through text with combining marks
Upside Down Text — upside-down-text — Flip text upside down
Small Caps Text — small-caps-text — sᴍᴀʟʟ ᴄᴀᴘs Unicode text
Bubble Text — bubble-text — Ⓒⓘⓡⓒⓛⓔⓓ and squared letters
QR Code Generator — qr-generator — Links, text, Wi-Fi, contacts and more, PNG or SVG

### Security (36)
Password Generator — password-generator — Strong random passwords with entropy estimate
Passphrase Generator — passphrase-generator — Memorable multi-word passphrases
Random String Generator — random-string — Random strings from any character set
Secret Key Generator — secret-generator — 256-bit keys as hex, Base64 or Base64URL
EXIF Viewer — exif-viewer — See exactly what your photos reveal
EXIF Remover — exif-remover — Remove location and camera data from photos
Text Redactor — text-redactor — Black out emails, phone numbers, cards and names
Token Inspector — jwt-inspect — Check a JWT’s claims and expiry before using it
Random Hex Generator — random-hex — Secure random hexadecimal strings
Random Base64 / Key Generator — random-base64 — Secure random bytes as hex, Base64 and Base64URL
PIN Generator — pin-generator — Random numeric PINs
File Hash / Checksum — file-hash — SHA-256, SHA-384, SHA-512 and SHA-1 of any file, verify downloads
Encrypt File — encrypt-file — Lock any file with a password (AES-256-GCM)
Decrypt File — decrypt-file — Open a .enc file encrypted with Encrypt File
Encrypt Text — encrypt-text — Turn a message into password-protected Base64
Decrypt Text — decrypt-text — Read a message encrypted with Encrypt Text
2FA Code Generator (TOTP) — totp-generator — Live authenticator codes from a secret or otpauth:// link, plus setup QR codes
Key Pair Generator — key-pair-generator — Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK
SSH Key Generator — ssh-key-generator — id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub
RSA Key Generator — rsa-key-generator — 2048–4096-bit RSA keys in PEM (SPKI / PKCS#8)
Image Metadata — image-metadata — Inspect EXIF, camera, GPS and dimensions
Remove Metadata — remove-metadata — Strip EXIF and GPS data without re-encoding
Blur & Redact — image-redact — Hide faces, names and numbers before sharing
Remove PDF Metadata — pdf-remove-metadata — Strip author, software and XMP metadata
Redact PDF (secure) — pdf-redact — Black out text so it is truly removed, search or draw, then flatten
Unlock PDF — pdf-unlock — Remove a PDF’s password or printing/copying restrictions
Protect PDF — pdf-protect — Encrypt a PDF with a password (AES-256)
Change PDF Password — pdf-change-password — Replace the password or permissions of a protected PDF
Restrict PDF Permissions — pdf-restrict — Block copying, editing or printing without an open password
JWT Decoder — jwt-decoder — Decode header and claims, verify HMAC signatures
Base64 Encoder — base64 — Encode text or files as Base64 and data URLs
Hash Generator — hash-generator — SHA-1, SHA-256, SHA-384, SHA-512 and HMAC
UUID Generator — uuid-generator — Generate UUID v4 and time-ordered v7 IDs
URL Cleaner — url-cleaner — Strip utm_, fbclid, gclid and other tracking from links
JWT Generator / Signer — jwt-generator — Sign JWTs with HS256, RS256, PS256, ES256 or EdDSA
File Inspector — file-inspector — Type, signature, metadata and hex for any file

### Media (41)
Audio Inspector — audio-inspector — Format, duration, sample rate, tags and waveform
Waveform Viewer — audio-waveform — Render a waveform image for any audio file
Audio Trimmer — audio-trimmer — Cut a section of audio and save it as WAV
Video Metadata — video-inspector — Duration, resolution and frame preview
Video Frame Extractor — video-frames — Save frames at any time or interval as images
Video Thumbnails — video-thumbnails — A grid of evenly spaced thumbnails from a video
Video to GIF — video-to-gif — Turn a short clip into an animated GIF
GIF Frame Extractor — gif-frames — Split an animated GIF into individual frames
Audio Spectrogram — audio-spectrogram — See frequencies over time; find the dominant pitch
Extract Audio from Video — extract-audio — Save a video’s soundtrack as WAV (trim and fade optional)
Change Audio Volume — audio-volume — Make audio louder or quieter, with fades
Audio Fade In / Out — audio-fade — Add smooth fades to a clip
Trim Video — video-trim — Cut a clip out of a video and save it (re-encoded in real time)
Crop Video — video-crop — Crop to 1:1, 9:16, 4:5 or 16:9
Compress Video — video-compress — Smaller video by lowering resolution and bitrate
Resize Video — video-resize — Scale a video down to any size
Remove Audio from Video — mute-video — A silent copy of your video
Images to GIF — gif-maker-media — Turn a set of images into an animated GIF
Screen Recorder — screen-recorder — Record your screen, a window or a tab, with mic and system audio
Webcam Recorder — webcam-recorder — Record video from your camera and microphone
Voice Recorder — voice-recorder — Record audio from your microphone, save as WebM/M4A or WAV
Webcam Photo — webcam-photo — Take photos with your camera, with a countdown
Change Audio Speed — audio-speed — Speed up or slow down audio (pitch follows, like a tape)
Change Tempo (Keep Pitch) — audio-tempo — Faster or slower audio without the chipmunk effect
Pitch Shifter — audio-pitch — Shift pitch up or down in semitones, keeping the length
Reverse Audio — reverse-audio — Play a recording backwards
Normalize Audio — normalize-audio — Raise the level so the loudest peak hits a target
Remove Silence — remove-silence — Cut long pauses and trim silent starts and ends
Stereo ↔ Mono — stereo-to-mono — Mix to mono, duplicate to stereo, swap or extract channels
Audio to WAV Converter — audio-converter — Convert MP3, M4A, Ogg, FLAC or video audio to WAV (16/24/32-bit, any sample rate)
Audio Joiner — audio-joiner — Merge several audio files into one, with gaps or crossfades
Tone Generator — tone-generator — Sine, square, saw and triangle tones at any frequency
White / Pink / Brown Noise — noise-generator — Noise for focus, sleep or acoustic testing
Frequency Sweep — frequency-sweep — A tone gliding from low to high, test speakers and hearing
Binaural Beats — binaural-beats — Slightly different tones in each ear (headphones)
DTMF Tone Generator — dtmf-generator — Telephone keypad tones for any number
Metronome — metronome — Accurate clicks with accents, 30–260 BPM
Rotate / Flip Video — video-rotate — Turn a sideways video upright or mirror it
Change Video Speed — video-speed — Speed up or slow down a video (audio pitch is kept)
Video Converter (WebM / MP4) — video-converter — Re-encode a video to WebM or MP4, whatever this browser can encode
GIF Maker — gif-maker — Animated GIFs from a sequence of images

## Global shell

- Desktop: full-height sidebar + main. Skip link. Sidebar: brand, `Search everything ⌘K`, Home/Recent/Favorites, collapsible Tools group with 13 categories and first 3 tools, collapse control, bottom support/contact/privacy/settings.
- Dashboard header strip: `⌘K search`, `⌘O open a file`, `⌘V paste`, Language: EN, Local badge popover, theme toggle, settings.
- Command palette: native dialog; placeholder `Search tools, categories, recent files…`; groups Favorites, Recent, Navigation, Categories, Recent files, Tools; footer `546 tools · runs locally`; diacritic-insensitive token search; ↑↓/Enter/Esc.
- Shortcuts: mod+K search, mod+O open file, mod+V paste file/text, shift+? shortcuts, Esc dismiss; editors add mod+Z/Shift+Z, mod+S save project, mod+E export, mod+0/1 zoom, mod ±, space pan, delete; Photo Editor v/c/t/r/o/a/b/e.
- Locales: en, zh, ja, es, fr, de, hi, ar (RTL), URL prefix, hreflang, `lang`/`dir` set by inline head script; tool metadata falls back to English.
- Persistence: IndexedDB `everything-local` v3 stores `kv`, `favorites`, `recents`, `projects`, `files`, `pdfSessions`, `pdfBlobs`. `kv.preferences`: sidebarCollapsed false, rememberFiles true, keepFileCopies false, exportFormats {}. File records: id `name:size:lastModified`, name, size, type, kind, format, toolId, openedAt, thumb (≤60MB guard, max 240px, JPEG 0.72), optional blob when keepFileCopies. Cap 12 new files/call, 24 records total. Clear/remove/drop/erase helpers; in-memory Map fallback. `localStorage["everything-theme"]` light/dark/system; sessionStorage support popup.
- Settings: Theme Light/Dark/System; Recent files On + Clear; Keep copies Off (up to 25 MB); Sidebar Expanded; Recently used tools Clear; Local data storage estimate + Erase all.
- Privacy: no API routes, no uploads, no third-party trackers, no cookies; self-hosted analytics (we omit analytics entirely); SVG sanitised; Markdown blocks remote images; capability list; limits (HEIC, encrypted PDF, HMAC-only JWT, no OCR).

## Home section order

1 header strip; 2 hero (`Everything you need. Right in your browser.`); 3 universal drop (`Drop anything / We’ll figure out what it is.`, chips Image/PDF/CSV/JSON/ZIP/Text/Audio/Video/SVG/Font, `Choose file`, `Paste ⌘V`); 4 stats (tools/categories/uploads 0); 5 sponsors (omit: original local note instead); 6 category chips; 7 quick actions 12 tools: Photo Editor, Image Compressor, Image Converter, Merge PDF, Split PDF, Compress PDF, CSV Studio, JSON Formatter, Password Generator, Unit Converter, ZIP Creator, Word Counter; 8 recent files; 9 your tools; 10 most used 16: Photo Editor, Image Compressor, Image Converter, Merge PDF, PDF Editor, Compress PDF, Split PDF, Unlock PDF, JSON Formatter, Regex Tester, Diff Checker, QR Code Generator, Password Generator, UUID Generator, Base64 Encoder, Timestamp Converter; 11 browse all categories; 12 category showcases; 13 privacy band (No uploads, No account, No cloud AI, Works offline); 14 footer.

Universal drop detection: read first 4096 chars; image→images, svg→design, pdf→pdf, csv/json→data, zip→files, markdown/text→text, sql/yaml/xml/html→developer, font→design, audio/video→media. Show recommended tools; handoff via in-memory Map; multiple same-kind or mixed files → tools with `multiple`.

## Tool page anatomy

Breadcrumb, Related dropdown, favorite star, Local badge, search; `Loading tool…` placeholder; dynamic client tool; status footer `Ready · Runs in this browser · nothing uploaded`. Below tool: category · Free · No upload · No sign-up; `How to … for free, with no upload`; 3 numbered steps; keywords; three bullets; FAQ 5–6 Q&As; feedback line; Related tools; `All <Category> tools →`. SEO: unique title/description/canonical/hreflang/OG.

Shared UI: ToolPage, FileDropZone (drop/choose file/choose folder/paste ⌘V, progress bar), Field, Checkbox, Select, Switch, Slider (double-click reset), Number, Textarea, Badge, KeyValue, Section, ExportDialog (PNG/JPEG/WebP/AVIF, quality, dimensions, copy/download), Result comparison with divider, ToolActions/useToolStatus, useObjectUrl, toasts.

Representative options:
- Image Compressor: Format PNG/JPEG/WebP/AVIF/Same, Quality, Max dimension, Original/Output/Savings, note that re-encoding strips EXIF.
- Image Converter: Output format, Quality, Background for transparent pixels (JPEG), Resize mode None/Max size/Percent/Exact, Longest side, Scale, Suffix, File names.
- PDF Merge: file list with move up/down/remove, Add PDFs, password-protected error.
- PDF Split: Ranges/Each/Every N, page ranges, pages per file, Pick/All/None/Odd/Even, ZIP for multiple files.
- CSV Studio: Table/Columns/Chart views; Bar/Line/Area/Histogram/Scatter/Pie; stats; clean ops; filters; export CSV/TSV/JSON and PNG/SVG chart.
- JSON Studio: Beautify/Minify/Export/Open/Sample/Go to error; Raw/Tree/Table/Schema/YAML/CSV; indentation; sort keys; JSON Lines; expand/collapse; size/depth/keys stats; SQL dialect selector.
- Password Generator: modes Generator/Password/Passphrase/Random string/Secret key; Length, character classes, avoid look-alikes, words, separator, capitalize, add digit, charset presets, key size, how many, Copy all; strength labels.
- Unit Converter: From, Swap units, To, Copy result; decimal vs binary data units note.
- ZIP Creator: Create/Extract, archive name, Add files/folder, compression Store/Fast/Balanced/Smallest, table, filter, folder structure preserved.
- Word Counter: live stats (Words, Characters, Sentences, Paragraphs, Lines, Unique words, Bytes, Reading/Speaking time, Avg sentence, Avg word, Longest word, reading speed, most frequent words) with tabs Counts/Readability/Most frequent words/Text.

Error strings: `This image could not be opened.`, `This PDF could not be processed.`, `This file could not be read as CSV.`, `This archive could not be opened.`, `This PDF is password-protected.`, `Not supported by this browser`, `The clipboard is empty.`, `Operation cancelled`.

Batch: multi-file results download as ZIP; folder drop supported; progress + AbortError → `Operation cancelled`.
