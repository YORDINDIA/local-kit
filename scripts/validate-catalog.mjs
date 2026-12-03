// Catalog validation and reproducible registry generation.
// Run: node scripts/validate-catalog.mjs
// Regenerate: node scripts/validate-catalog.mjs --generate
// The registry is the single source of truth for feature impl ids.

import { readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const REGISTRY_URL = new URL("../src/core/registry.ts", import.meta.url);
const IMPL_MAP_URL = new URL("../reports/impl-map.md", import.meta.url);
const CATALOG_URL = new URL("../src/sourceCatalog.json", import.meta.url);
const RESEARCH_URL = new URL("../reports/jellykit-research.md", import.meta.url);

export const CATEGORY_IDS = [
  "images", "pdf", "data", "developer", "text", "design",
  "career", "files", "utilities", "business", "social", "security", "media",
];

// Display counts from reports/jellykit-research.md. Career is a sponsor-only
// page with no tool records, so its count is 0 by task contract.
export const RESEARCH_COUNTS = {
  images: 99, pdf: 61, data: 38, developer: 134, text: 68, design: 45,
  career: 0, files: 17, utilities: 90, business: 32, social: 33,
  security: 36, media: 41,
};

const LABELS = {
  images: "Images", pdf: "PDF", data: "Data", developer: "Developer",
  text: "Text", design: "Design", career: "Career", files: "Files",
  utilities: "Utilities", business: "Business", social: "Social",
  security: "Security", media: "Media",
};

const META = {
  images: ["Edit, convert, and optimise images locally.", "coral", "#FFF1EB"],
  pdf: ["Merge, split, organise, sign, and inspect PDFs.", "rose", "#FDECEF"],
  data: ["Explore, clean, chart, and convert structured data.", "cyan", "#E5F5F5"],
  developer: ["Format, encode, decode, test, and generate code.", "blue", "#E9F1FD"],
  text: ["Write, clean, count, and transform text.", "violet", "#F1ECFD"],
  design: ["Build colour, type, CSS, SVG, and layout assets.", "amber", "#FBF1DF"],
  career: ["Career resources and sponsor information.", "slate", "#EFEEEB"],
  files: ["Inspect, archive, compare, and analyse files.", "slate", "#ECEFEF"],
  utilities: ["Convert units and solve everyday calculations.", "green", "#E7F4EB"],
  business: ["Create documents and understand the numbers.", "orange", "#FDF0E5"],
  social: ["Prepare posts, captions, and platform assets.", "pink", "#FDECF4"],
  security: ["Generate, inspect, and protect secrets locally.", "red", "#FBEAE8"],
  media: ["Inspect, trim, and transform audio and video.", "indigo", "#EBEAFB"],
};

const F = (impl, slugs, mode = "none", opts = null, owner = null) => ({
  impl, slugs: slugs.trim().split(/\s+/), mode, opts, owner,
});

// Each family produces one feature module. Aliases are selected by `preset`.
// Family ids are kebab-case and are almost always a research slug.
const FAMILIES = [
  // Images and design -----------------------------------------------------
  F("photo-editor", "photo-editor"),
  F("screenshot-studio", "screenshot-studio"),
  F("image-compress", "image-compress image-optimizer batch-compress", "compress", "imageCompress"),
  F("image-convert", "image-convert jpg-to-png png-to-jpg jpg-to-webp png-to-webp webp-to-jpg webp-to-png avif-to-jpg avif-to-png bmp-to-png gif-to-png batch-convert", "imageConvert", "imageConvert"),
  F("image-resize", "image-resize batch-resize", "batch", "imageResize"),
  F("image-crop", "image-crop batch-crop", "batch", "imageCrop"),
  F("image-rotate", "image-rotate image-flip batch-rotate image-transform", "rotate", "imageRotate"),
  F("image-redact", "image-redact"),
  F("pixelate-image", "image-pixelate pixel-art-maker", "pixelate", "imageEffects"),
  F("image-split", "image-split"),
  F("image-combine", "image-combine screenshot-stitch-vertical screenshot-stitch-horizontal", "combine"),
  F("contact-sheet", "contact-sheet"),
  F("image-palette", "color-extractor image-palette", "palette", "color"),
  F("image-dimensions", "image-dimensions"),
  F("image-compare", "image-compare"),
  F("image-watermark", "image-watermark add-text-to-image", "watermark", "text"),
  F("image-effects", "image-filters image-effects grayscale-image sepia-filter invert-image duotone-generator posterize-image threshold-image emboss-image edge-detection photo-to-sketch halftone-generator colorize-image vignette-effect film-grain blur-image sharpen-image gamma-correction hue-shift solarize-image", "imageEffects", "imageEffects"),
  F("image-border", "image-border rounded-corners circle-crop", "frame"),
  F("image-color-blindness", "image-color-blindness color-blindness-simulator", "colorBlind"),
  F("image-viewer", "image-viewer"),
  F("browser-mockup", "browser-mockup macos-window-frame windows-window-frame phone-mockup laptop-mockup", "mockup"),
  F("favicon-generator", "favicon-generator text-favicon image-to-ico app-icon-generator", "favicon"),
  F("remove-background", "remove-background remove-white-background signature-extractor green-screen-remover", "bgRemove"),
  F("meme-generator", "meme-generator add-caption", "watermark"),
  F("sprite-sheet-generator", "sprite-sheet-generator"),
  F("placeholder-image", "placeholder-image"),
  F("image-to-base64", "image-to-base64", null, "base64"),
  F("batch-images", "batch-images"),
  F("images-to-pdf", "images-to-pdf", null, null, "pdf-files-security"),
  F("gif-maker", "gif-maker gif-frames", "gif", null, "images-design"),
  F("gif-maker-media", "gif-maker-media video-to-gif", "gif", null, "media-utils-business-social"),
  F("webcam-photo", "webcam-photo"),
  F("svg-tools", "svg-tools svg-optimizer svg-inspector svg-to-png", "svg"),
  F("background-generator", "background-generator mesh-gradient-generator pattern-generator css-pattern-generator noise-texture-generator css-noise-generator gradient-generator", "bgGen"),
  F("color-tools", "color-tools palette-generator", "color", "color"),
  F("contrast-checker", "contrast-checker"),
  F("css-shadow", "css-shadow border-radius type-scale text-shadow-generator glassmorphism-generator neumorphism-generator neo-brutalism-generator css-button-generator css-blob-generator spacing-calculator responsive-font-calculator", "cssGen", "codeGen"),
  F("font-pairing", "font-pairing font-inspector", "font"),
  F("px-to-rem", "px-to-rem clamp-generator viewport-calculator grid-calculator golden-ratio number-base-converter aspect-ratio dpi-calculator resolution-calculator", "layout", "layout", "images-design"),
  F("code-to-image", "code-to-image og-image-maker", "codeImage", "codeGen", "images-design"),
  F("image-metadata", "image-metadata", null, null, "images-design"),
  F("remove-metadata", "remove-metadata", null, null, "images-design"),
  F("image-to-ascii", "image-to-ascii", null, null, "images-design"),

  // PDF -------------------------------------------------------------------
  F("pdf-studio", "pdf-studio pdf-editor pdf-viewer pdf-organizer pdf-flatten", "pdfMode"),
  F("pdf-compress", "pdf-compress"),
  F("pdf-merge", "pdf-merge pdf-interleave pdf-n-up pdf-booklet", "pdfMode", "pdfMerge"),
  F("pdf-split", "pdf-split pdf-extract pdf-delete-pages pdf-reorder pdf-rotate pdf-duplicate pdf-reverse pdf-delete-blank pdf-extract-odd-even pdf-crop pdf-resize pdf-margins", "pdfMode", "pdfSplit"),
  F("pdf-unlock", "pdf-unlock pdf-protect pdf-change-password pdf-restrict", "pdfMode"),
  F("pdf-redact", "pdf-redact"),
  F("pdf-annotate", "pdf-annotate pdf-sign pdf-watermark pdf-page-numbers pdf-header-footer pdf-add-date pdf-bates", "pdfMode"),
  F("pdf-to-images", "pdf-to-images pdf-to-jpg pdf-to-png pdf-to-webp pdf-images pdf-screenshot", "pdfFormat"),
  F("pdf-to-text", "pdf-to-text pdf-word-counter pdf-to-html", "pdfMode", "text"),
  F("pdf-inspector", "pdf-inspector pdf-remove-metadata pdf-size-analyzer pdf-structure pdf-page-counter pdf-page-dimensions pdf-version pdf-fonts pdf-attachments pdf-color-space", "pdfMode"),
  F("pdf-compare", "pdf-compare"),
  F("pdf-presentation", "pdf-presentation"),
  F("text-to-pdf", "text-to-pdf markdown-to-pdf docx-to-pdf pptx-to-pdf html-to-pdf", "docToPdf", "text", "pdf-files-security"),

  // Files and security ----------------------------------------------------
  F("zip-tool", "zip-tool zip-create zip-browser", "zip", "zip"),
  F("file-inspector", "file-inspector file-type-detector folder-inspector file-size-analyzer duplicate-files file-compare hex-viewer", "fileTool", null, "pdf-files-security"),
  F("batch-rename", "batch-rename"),
  F("encrypt-file", "encrypt-file decrypt-file", "crypto", "text"),
  F("password-generator", "password-generator passphrase-generator random-string secret-generator random-hex random-base64 pin-generator", "password", "password", "pdf-files-security"),
  F("hash-generator", "hash-generator file-hash", "hash", "hash", "pdf-files-security"),
  F("uuid-generator", "uuid-generator nanoid-generator", "id"),
  F("text-redactor", "text-redactor", null, "text"),
  F("jwt-decoder", "jwt-decoder jwt-generator jwt-inspect", "jwt", "text"),
  F("exif-viewer", "exif-viewer exif-remover", "exif", null, "pdf-files-security"),
  F("encrypt-text", "encrypt-text decrypt-text", "crypto", "text"),
  F("key-pair-generator", "key-pair-generator ssh-key-generator rsa-key-generator", "keyPair"),
  F("totp-generator", "totp-generator"),

  // Data, text, and developer ---------------------------------------------
  F("csv-studio", "csv-studio csv-analyzer csv-cleaner csv-chart csv-duplicates csv-missing csv-split-column csv-merge-columns csv-sort-filter csv-to-json json-to-csv tsv-to-csv csv-to-tsv csv-delimiter-converter csv-validator csv-formatter csv-to-sql json-to-sql", "csv", "csvStudio"),
  F("json-studio", "json-studio json-formatter json-validator json-viewer json-schema json-diff json-minifier json-sort-keys json-flatten json-unflatten json-escape json-unescape json-path json-to-typescript yaml-json", "json", "jsonStudio"),
  F("statistics-calculator", "statistics-calculator standard-deviation percentile-calculator average-calculator weighted-average", "stats", "finance", "text-data-dev"),
  F("mock-data-generator", "mock-data-generator mock-json mock-csv", "mock"),
  F("regex-tester", "regex-tester regex-library regex-escape regex-splitter regex-match-extractor", "regex", "regex"),
  F("diff-checker", "diff-checker text-diff markdown-diff", "diff"),
  F("base64", "base64 base64-decode", "base64", "base64"),
  F("url-parser", "url-parser url-encoder url-decoder url-cleaner utm-cleaner query-string-builder query-string-parser utm-builder", "url", "urlTool"),
  F("html-entities", "html-entities html-decode strip-html-tags smart-quotes", "codec"),
  F("hex-encoder", "hex-encoder hex-decoder binary-converter ascii-converter octal-converter unicode-converter code-point-converter base32-encoder rot13 morse-code unicode-inspector ascii-table whitespace-visualizer", "codec"),
  F("sql-formatter", "sql-formatter sql-minifier sql-insert-generator sql-in-clause", "sql", "codeGen"),
  F("yaml-formatter", "yaml-formatter", "codec"),
  F("xml-formatter", "xml-formatter xml-validator", "codec"),
  F("cron-helper", "cron-helper"),
  F("http-status", "http-status http-headers-reference mime-lookup git-commands semver-calculator semver-parser github-url-parser", "reference"),
  F("user-agent", "user-agent browser-info keyboard-tester", "browser"),
  F("http-client", "http-client curl-converter curl-generator fetch-generator axios-generator httpie-generator", "http", "request"),
  F("gitignore-generator", "gitignore-generator conventional-commit git-branch-name", "git"),
  F("subnet-calculator", "subnet-calculator cidr-splitter ip-range-to-cidr ipv6-calculator ip-converter chmod-calculator", "network"),
  F("html-formatter", "html-formatter html-minifier css-formatter css-minifier", "codeFormat", "codeFormat"),
  F("html-playground", "html-playground css-playground javascript-playground", "playground", "codeGen"),
  F("timestamp-converter", "timestamp-converter unix-timestamp", "timestamp"),
  F("timezone-converter", "timezone-converter", null, "dateTime", "text-data-dev"),
  F("case-converter", "case-converter camel-case pascal-case snake-case kebab-case slug-generator constant-case dot-case path-case lowercase uppercase title-case sentence-case", "case"),
  F("text-analyzer", "text-analyzer word-counter character-counter reading-time sentence-counter paragraph-counter line-counter duplicate-word-finder repeated-phrase-finder social-character-counter", "focus", "textAnalyzer", "text-data-dev"),
  F("text-cleaner", "text-cleaner remove-duplicate-lines sort-lines reverse-lines remove-empty-lines shuffle-lines line-numbers trim-whitespace remove-extra-spaces", "lines", "textLines"),
  F("extract-urls", "extract-urls extract-emails extract-hashtags extract-mentions extract-numbers extract-phone-numbers markdown-link-extractor", "extract"),
  F("find-replace", "find-replace", "findReplace", "findReplace"),
  F("lorem-ipsum", "lorem-ipsum"),
  F("markdown-editor", "markdown-editor markdown-preview markdown-to-html html-to-markdown markdown-toc markdown-formatter", "markdown", "markdown"),
  F("fancy-text-generator", "fancy-text-generator bold-text-generator italic-text-generator cursive-text-generator strikethrough-text upside-down-text small-caps-text bubble-text fancy-to-plain-text", "fancy"),

  // Utilities, business, social, and media --------------------------------
  F("compound-interest", "compound-interest percentage-calculator percentage-change ratio-calculator cagr-calculator loan-calculator emi-calculator discount-calculator tip-calculator simple-interest sip-calculator inflation-calculator savings-goal rule-of-72 unit-price vat-calculator profit-margin markup-calculator break-even-calculator revenue-calculator commission-calculator roas-calculator conversion-rate ctr-calculator cpm-calculator cpc-calculator salary-calculator roi-calculator freelance-rate-calculator split-bill fuel-cost-calculator electricity-cost-calculator mortgage-calculator proportion-calculator", "finance", "finance"),
  F("unit-converter", "unit-converter length-converter weight-converter temperature-converter speed-converter area-converter volume-converter bytes-converter", "unit", "unit"),
  F("scientific-calculator", "scientific-calculator prime-checker gcd-lcm factorial-calculator exponent-calculator logarithm-calculator modulo-calculator quadratic-solver fraction-calculator roman-numerals number-to-words amount-in-words", "number"),
  F("time-calculator", "time-calculator date-difference week-number iso-8601-formatter relative-time countdown-timer duration-calculator working-days add-days world-clock", "dateTime", "dateTime"),
  F("random-number", "random-number random-color random-name random-picker dice-roller", "random", "random"),
  F("stopwatch", "stopwatch timer pomodoro-timer", "timer"),
  F("bmi-calculator", "bmi-calculator calorie-calculator age-calculator pace-calculator", "health"),
  F("qr-generator", "qr-generator wifi-qr vcard-qr qr-scanner", "qr", "qr"),
  F("barcode-generator", "barcode-generator ean-barcode upc-barcode", "barcode"),
  F("tone-generator", "tone-generator noise-generator frequency-sweep binaural-beats dtmf-generator metronome", "tone"),
  F("invoice-generator", "invoice-generator receipt-generator quote-generator bill-generator expense-report packing-slip invoice-hours purchase-order proforma-invoice credit-note", "document", "docGen"),
  F("audio-inspector", "audio-inspector audio-waveform audio-spectrogram", "audio"),
  F("audio-trimmer", "audio-trimmer audio-volume audio-fade audio-speed audio-tempo audio-pitch reverse-audio normalize-audio remove-silence stereo-to-mono audio-converter audio-joiner", "audio", "audioEdit"),
  F("video-inspector", "video-inspector video-frames video-thumbnails video-trim video-crop video-compress video-resize mute-video video-rotate video-speed video-converter extract-audio", "video", "videoEdit"),
  F("screen-recorder", "screen-recorder webcam-recorder voice-recorder", "recorder"),
  F("social-image-maker", "social-image-maker social-image-resizer instagram-post-image instagram-story-image x-post-image x-header-image linkedin-post-image linkedin-banner-image youtube-thumbnail-image youtube-banner-image profile-picture-maker", "socialImage", "socialImage"),
  F("caption-formatter", "caption-formatter line-break-formatter hashtag-formatter thread-splitter", "socialText", "text"),
];

const CASE = {
  "case-converter": "auto", "camel-case": "camel", "pascal-case": "pascal",
  "snake-case": "snake", "kebab-case": "kebab", "slug-generator": "slug",
  "constant-case": "constant", "dot-case": "dot", "path-case": "path",
  lowercase: "lower", uppercase: "upper", "title-case": "title", "sentence-case": "sentence",
};
const FOCUS = {
  "text-analyzer": "all", "word-counter": "words", "character-counter": "characters",
  "reading-time": "reading", "sentence-counter": "sentences",
  "paragraph-counter": "paragraphs", "line-counter": "lines",
  "duplicate-word-finder": "duplicates", "repeated-phrase-finder": "phrases",
  "social-character-counter": "social",
};
const PASSWORD = {
  "password-generator": "password", "passphrase-generator": "passphrase",
  "random-string": "string", "secret-generator": "secret", "random-hex": "hex",
  "random-base64": "base64", "pin-generator": "pin",
};
const EXIF = {
  "exif-viewer": "view", "exif-remover": "remove", "image-metadata": "view", "remove-metadata": "remove",
};
const KEYPAIR = { "key-pair-generator": "generic", "ssh-key-generator": "ssh", "rsa-key-generator": "rsa" };
const ZIP = { "zip-tool": "extract", "zip-create": "create", "zip-browser": "browse" };
const FAVICON = { "favicon-generator": "logo", "text-favicon": "text", "image-to-ico": "file", "app-icon-generator": "app" };
const BG_REMOVE = {
  "remove-background": "plain", "remove-white-background": "white",
  "signature-extractor": "signature", "green-screen-remover": "green",
};
const SVG_MODE = { "svg-tools": "view", "svg-optimizer": "optimize", "svg-inspector": "inspect", "svg-to-png": "rasterize" };
const GIF = { "gif-maker": "images", "gif-maker-media": "images", "gif-frames": "frames", "video-to-gif": "video" };
const TIMER = { stopwatch: "stopwatch", timer: "timer", "pomodoro-timer": "pomodoro" };
const QR = { "qr-generator": "link", "wifi-qr": "wifi", "vcard-qr": "vcard", "qr-scanner": "scan" };
const BARCODE = { "barcode-generator": "code128", "ean-barcode": "ean13", "upc-barcode": "upca" };
const LANG = {
  "html-formatter": "html", "html-minifier": "html", "css-formatter": "css",
  "css-minifier": "css", "html-playground": "html", "css-playground": "css",
  "javascript-playground": "javascript", "sql-formatter": "sql", "sql-minifier": "sql",
};
const CSV_VIEW = {
  "csv-studio": "table", "csv-analyzer": "columns", "csv-cleaner": "clean",
  "csv-chart": "chart", "csv-duplicates": "duplicates", "csv-missing": "missing",
  "csv-split-column": "split", "csv-merge-columns": "merge", "csv-sort-filter": "sort",
  "csv-to-json": "json", "json-to-csv": "from-json", "tsv-to-csv": "from-tsv",
  "csv-to-tsv": "tsv", "csv-delimiter-converter": "delimiter", "csv-validator": "validate",
  "csv-formatter": "format", "csv-to-sql": "sql", "json-to-sql": "sql",
};
const JSON_VIEW = {
  "json-studio": "raw", "json-formatter": "raw", "json-validator": "validate",
  "json-viewer": "tree", "json-schema": "schema", "json-diff": "diff",
  "json-minifier": "minify", "json-sort-keys": "sort", "json-flatten": "flatten",
  "json-unflatten": "unflatten", "json-escape": "escape", "json-unescape": "unescape",
  "json-path": "path", "json-to-typescript": "typescript", "yaml-json": "yaml",
};
const MOCK = { "mock-data-generator": "json", "mock-json": "json", "mock-csv": "csv" };
const FRAME = { "image-border": "border", "rounded-corners": "rounded", "circle-crop": "circle" };
const COLOR_BLIND = { "image-color-blindness": "image", "color-blindness-simulator": "palette" };
const PALETTE = { "color-extractor": "colors", "image-palette": "css" };
const COMBINE = {
  "image-combine": "grid", "screenshot-stitch-vertical": "vertical", "screenshot-stitch-horizontal": "horizontal",
};
const ROTATE = {
  "image-rotate": "rotate", "image-flip": "flip", "batch-rotate": "batch-rotate", "image-transform": "transform",
};
const WATERMARK = { "image-watermark": "stamp", "add-text-to-image": "text", "meme-generator": "meme", "add-caption": "caption" };
const FONT = { "font-pairing": "pairing", "font-inspector": "preview" };
const HASH = { "hash-generator": "text", "file-hash": "file" };
const CIPHER = { "encrypt-text": "encrypt", "decrypt-text": "decrypt", "encrypt-file": "encrypt", "decrypt-file": "decrypt" };
const BASE64_MODE = { base64: "encode", "base64-decode": "decode", "image-to-base64": "image" };

function presetFor(mode, slug) {
  switch (mode) {
    case "compress":
      if (slug === "image-optimizer") return { format: "webp", optimize: true };
      if (slug === "batch-compress") return { batch: true };
      return undefined;
    case "imageConvert": {
      if (slug === "image-convert") return undefined;
      if (slug === "batch-convert") return { batch: true };
      const m = slug.match(/^(.+)-to-(.+)$/);
      return m ? { from: m[1], to: m[2] } : { batch: true };
    }
    case "batch": return slug === slug.replace(/^batch-/, "") ? undefined : { batch: true };
    case "rotate": return { mode: ROTATE[slug] ?? "rotate", batch: slug.startsWith("batch") || slug === "image-transform" };
    case "pixelate": return { scope: slug === "image-pixelate" ? "selection" : "full" };
    case "combine": return { axis: COMBINE[slug] ?? "grid" };
    case "palette": return { mode: PALETTE[slug] ?? "colors" };
    case "imageEffects": return { effect: slug };
    case "frame": return { shape: FRAME[slug] ?? "border" };
    case "colorBlind": return { mode: COLOR_BLIND[slug] ?? "image" };
    case "mockup": return { frame: slug };
    case "favicon": return { source: FAVICON[slug] ?? "logo" };
    case "bgRemove": return { mode: BG_REMOVE[slug] ?? "plain" };
    case "watermark": return { mode: WATERMARK[slug] ?? "stamp" };
    case "svg": return { mode: SVG_MODE[slug] ?? "view" };
    case "bgGen": return { mode: slug };
    case "color": return { mode: slug === "color-tools" ? "picker" : "palette" };
    case "cssGen": return { mode: slug };
    case "font": return { mode: FONT[slug] ?? "preview" };
    case "layout": return { mode: slug };
    case "codeImage": return { source: slug === "og-image-maker" ? "og" : "code" };
    case "pdfMode": return { mode: slug.replace(/^pdf-/, "") };
    case "pdfFormat": return { format: slug === "pdf-images" ? "images" : slug.replace(/^pdf-to-/, "") };
    case "docToPdf": return { source: slug.replace(/-to-pdf$/, "") };
    case "zip": return { tab: ZIP[slug] ?? "extract" };
    case "fileTool": return { mode: slug };
    case "crypto": return { mode: CIPHER[slug] ?? "encrypt" };
    case "password": return { mode: PASSWORD[slug] ?? "password" };
    case "findReplace": return { op: "find-replace" };
    case "hash": return { source: HASH[slug] ?? "text" };
    case "id": return { kind: slug === "uuid-generator" ? "uuid" : "nanoid" };
    case "jwt": return { mode: slug.replace(/^jwt-/, "") };
    case "exif": return { mode: EXIF[slug] ?? "view" };
    case "keyPair": return { kind: KEYPAIR[slug] ?? "generic" };
    case "csv": return { view: CSV_VIEW[slug] ?? slug };
    case "json": return { view: JSON_VIEW[slug] ?? slug };
    case "stats": return { mode: slug };
    case "mock": return { format: MOCK[slug] ?? "json" };
    case "regex": return { mode: slug };
    case "diff": return { mode: slug };
    case "base64": return { mode: BASE64_MODE[slug] ?? "encode" };
    case "url": return { mode: slug };
    case "codec": return { mode: slug };
    case "sql": return { mode: slug };
    case "reference": return { kind: slug };
    case "browser": return { mode: slug };
    case "http": return { target: slug };
    case "git": return { mode: slug };
    case "network": return { mode: slug };
    case "codeFormat": return { language: LANG[slug] ?? "text", mode: slug.includes("minifier") ? "minify" : "format" };
    case "playground": return { language: LANG[slug] ?? "html" };
    case "timestamp": return { mode: slug };
    case "case": return { case: CASE[slug] ?? "auto" };
    case "focus": return { focus: FOCUS[slug] ?? "all" };
    case "lines": return { op: slug };
    case "extract": return { kind: slug };
    case "markdown": return { mode: slug };
    case "fancy": return { style: slug };
    case "finance": return { mode: slug };
    case "unit": return { kind: slug.replace(/-converter$/, "") || "unit" };
    case "number": return { mode: slug };
    case "dateTime": return { mode: slug };
    case "random": return { mode: slug };
    case "timer": return { mode: TIMER[slug] ?? "timer" };
    case "health": return { mode: slug };
    case "qr": return { kind: QR[slug] ?? "link" };
    case "barcode": return { format: BARCODE[slug] ?? "code128" };
    case "tone": return { mode: slug };
    case "document": return { kind: slug };
    case "audio": return { op: slug };
    case "video": return { op: slug };
    case "recorder": return { mode: slug };
    case "socialImage": return { platform: slug };
    case "socialText": return { mode: slug };
    case "gif": return { source: GIF[slug] ?? "images" };
    case "none":
    case null:
    case undefined:
      return undefined;
    default: throw new Error(`Unknown preset mode: ${mode}`);
  }
}

// Option sets are shared by reference so the generated registry stays small.
const OPTIONS = {
  imageCompress: [
    { key: "format", label: "Output format", type: "select", default: "same", options: [{ value: "same", label: "Same as source" }, { value: "png", label: "PNG" }, { value: "jpeg", label: "JPEG" }, { value: "webp", label: "WebP" }, { value: "avif", label: "AVIF" }] },
    { key: "quality", label: "Quality", type: "range", default: 80, min: 1, max: 100, step: 1 },
    { key: "maxDimension", label: "Longest side (px)", type: "number", min: 1, placeholder: "Leave empty for original size" },
  ],
  imageConvert: [
    { key: "format", label: "Output format", type: "select", default: "png", options: [{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPEG" }, { value: "webp", label: "WebP" }, { value: "avif", label: "AVIF" }, { value: "gif", label: "GIF" }] },
    { key: "quality", label: "Quality", type: "range", default: 85, min: 1, max: 100, step: 1, showWhen: { key: "format", equals: "jpeg" } },
    { key: "background", label: "Background for transparency", type: "color", default: "#ffffff" },
  ],
  imageResize: [
    { key: "width", label: "Width (px)", type: "number", min: 1 },
    { key: "height", label: "Height (px)", type: "number", min: 1 },
    { key: "lockAspect", label: "Lock aspect ratio", type: "boolean", default: true },
  ],
  imageCrop: [
    { key: "aspect", label: "Aspect ratio", type: "select", default: "free", options: [{ value: "free", label: "Free" }, { value: "1:1", label: "1:1" }, { value: "4:5", label: "4:5" }, { value: "16:9", label: "16:9" }] },
  ],
  imageRotate: [
    { key: "angle", label: "Rotation (degrees)", type: "number", default: 0, min: -180, max: 180 },
    { key: "flip", label: "Flip", type: "select", default: "none", options: [{ value: "none", label: "None" }, { value: "horizontal", label: "Horizontal" }, { value: "vertical", label: "Vertical" }] },
  ],
  imageEffects: [
    { key: "intensity", label: "Intensity", type: "range", default: 50, min: 0, max: 100, step: 1 },
    { key: "preset", label: "Look", type: "select", default: "default", options: [{ value: "default", label: "Default" }, { value: "strong", label: "Strong" }, { value: "subtle", label: "Subtle" }] },
  ],
  pdfMerge: [{ key: "outputName", label: "Output file name", type: "text", default: "merged.pdf" }],
  pdfSplit: [
    { key: "mode", label: "Split mode", type: "select", default: "ranges", options: [{ value: "ranges", label: "Page ranges" }, { value: "each", label: "Every page" }, { value: "every-n", label: "Every N pages" }] },
    { key: "ranges", label: "Ranges", type: "text", placeholder: "1-3, 5, 8-10", showWhen: { key: "mode", equals: "ranges" } },
    { key: "pagesPerFile", label: "Pages per file", type: "number", default: 1, min: 1 },
  ],
  csvStudio: [
    { key: "view", label: "View", type: "select", default: "table", options: [{ value: "table", label: "Table" }, { value: "columns", label: "Columns" }, { value: "chart", label: "Chart" }] },
    { key: "delimiter", label: "Delimiter", type: "select", default: ",", options: [{ value: "auto", label: "Detect" }, { value: ",", label: "Comma" }, { value: ";", label: "Semicolon" }, { value: "\t", label: "Tab" }] },
    { key: "hasHeader", label: "First row is a header", type: "boolean", default: true },
  ],
  jsonStudio: [
    { key: "view", label: "View", type: "select", default: "raw", options: [{ value: "raw", label: "Raw" }, { value: "tree", label: "Tree" }, { value: "table", label: "Table" }, { value: "schema", label: "Schema" }] },
    { key: "indent", label: "Indentation", type: "select", default: "2", options: [{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }] },
    { key: "sortKeys", label: "Sort keys", type: "boolean", default: false },
  ],
  password: [
    { key: "mode", label: "Mode", type: "select", default: "password", options: [{ value: "password", label: "Password" }, { value: "passphrase", label: "Passphrase" }, { value: "string", label: "Random string" }, { value: "secret", label: "Secret key" }] },
    { key: "length", label: "Length", type: "number", default: 16, min: 4, max: 256 },
    { key: "avoidLookalikes", label: "Avoid look-alike characters", type: "boolean", default: true },
  ],
  unit: [
    { key: "from", label: "From unit", type: "text", default: "km" },
    { key: "to", label: "To unit", type: "text", default: "mi" },
    { key: "precision", label: "Decimal places", type: "number", default: 6, min: 0, max: 15 },
  ],
  zip: [
    { key: "tab", label: "Mode", type: "select", default: "create", options: [{ value: "create", label: "Create" }, { value: "extract", label: "Extract" }, { value: "browse", label: "Browse" }] },
    { key: "compression", label: "Compression", type: "select", default: "balanced", options: [{ value: "store", label: "Store" }, { value: "fast", label: "Fast" }, { value: "balanced", label: "Balanced" }, { value: "smallest", label: "Smallest" }] },
  ],
  textAnalyzer: [
    { key: "focus", label: "Show", type: "select", default: "all", options: [{ value: "all", label: "All counts" }, { value: "words", label: "Words" }, { value: "reading", label: "Reading time" }] },
    { key: "readingSpeed", label: "Words per minute", type: "number", default: 200, min: 1 },
  ],
  qr: [
    { key: "kind", label: "Content", type: "select", default: "link", options: [{ value: "link", label: "Link" }, { value: "text", label: "Text" }, { value: "wifi", label: "Wi-Fi" }, { value: "vcard", label: "Contact" }] },
    { key: "size", label: "Image size (px)", type: "number", default: 256, min: 64, max: 2048 },
    { key: "format", label: "Format", type: "select", default: "png", options: [{ value: "png", label: "PNG" }, { value: "svg", label: "SVG" }] },
  ],
  audioEdit: [
    { key: "start", label: "Start (seconds)", type: "number", default: 0, min: 0 },
    { key: "end", label: "End (seconds)", type: "number", min: 0 },
    { key: "fade", label: "Fade (seconds)", type: "number", default: 0, min: 0 },
  ],
  videoEdit: [
    { key: "quality", label: "Quality", type: "select", default: "medium", options: [{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }] },
    { key: "start", label: "Start (seconds)", type: "number", default: 0, min: 0 },
  ],
  color: [
    { key: "format", label: "Color format", type: "select", default: "hex", options: [{ value: "hex", label: "HEX" }, { value: "rgb", label: "RGB" }, { value: "hsl", label: "HSL" }, { value: "oklch", label: "OKLCH" }] },
  ],
  codeGen: [
    { key: "language", label: "Target", type: "select", default: "javascript", options: [{ value: "javascript", label: "JavaScript" }, { value: "python", label: "Python" }, { value: "go", label: "Go" }, { value: "php", label: "PHP" }] },
  ],
  request: [
    { key: "url", label: "Request URL", type: "text", default: "https://example.com", placeholder: "https://example.com" },
    { key: "method", label: "Method", type: "select", default: "GET", options: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({ value, label: value })) },
    { key: "headers", label: "Headers (one per line)", type: "textarea", default: "", placeholder: "Accept: application/json" },
    { key: "body", label: "Body", type: "textarea", default: "" },
    { key: "json", label: "Send as JSON", type: "boolean", default: true },
  ],
  findReplace: [
    { key: "search", label: "Find", type: "text", default: "", placeholder: "Text to find" },
    { key: "replace", label: "Replace with", type: "text", default: "" },
    { key: "regex", label: "Use regular expression", type: "boolean", default: false },
    { key: "flags", label: "Flags", type: "text", default: "g", placeholder: "gimsuy" },
  ],
  finance: [{ key: "precision", label: "Decimal places", type: "number", default: 2, min: 0, max: 8 }],
  docGen: [
    { key: "currency", label: "Currency", type: "text", default: "USD" },
    { key: "taxRate", label: "Tax rate (%)", type: "number", default: 0, min: 0, max: 100 },
  ],
  socialImage: [
    { key: "platform", label: "Platform size", type: "select", default: "instagram-post", options: [{ value: "instagram-post", label: "Instagram post" }, { value: "instagram-story", label: "Instagram story" }, { value: "x-post", label: "X post" }, { value: "linkedin-post", label: "LinkedIn post" }, { value: "youtube-thumbnail", label: "YouTube thumbnail" }] },
  ],
  textLines: [{ key: "separator", label: "Separator", type: "text", default: "\n" }],
  markdown: [{ key: "sanitize", label: "Sanitize output", type: "boolean", default: true }],
  regex: [{ key: "flags", label: "Flags", type: "text", default: "g", placeholder: "gimsuy" }],
  base64: [{ key: "mode", label: "Mode", type: "select", default: "encode", options: [{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }] }],
  urlTool: [{ key: "mode", label: "Mode", type: "select", default: "parse", options: [{ value: "parse", label: "Parse" }, { value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }, { value: "clean", label: "Clean" }] }],
  hash: [
    { key: "algorithm", label: "Algorithm", type: "select", default: "SHA-256", options: [{ value: "SHA-1", label: "SHA-1" }, { value: "SHA-256", label: "SHA-256" }, { value: "SHA-384", label: "SHA-384" }, { value: "SHA-512", label: "SHA-512" }] },
  ],
  codeFormat: [{ key: "indent", label: "Indent", type: "select", default: "2", options: [{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }] }],
  random: [{ key: "count", label: "How many", type: "number", default: 1, min: 1, max: 1000 }],
  dateTime: [{ key: "timeZone", label: "Time zone", type: "text", default: "UTC", placeholder: "UTC, Asia/Kolkata, America/New_York" }],
  text: [{ key: "wrap", label: "Wrap output", type: "boolean", default: false }],
  layout: [{ key: "rootSize", label: "Root font size (px)", type: "number", default: 16, min: 1 }],
  pdfMergeExtra: [],
};

const NO_INPUT_IMAGES = new Set([
  "background-generator", "mesh-gradient-generator", "pattern-generator",
  "css-pattern-generator", "noise-texture-generator", "css-noise-generator",
  "gradient-generator", "placeholder-image", "text-favicon",
]);
const MULTI_IMAGES = new Set([
  "batch-resize", "batch-convert", "batch-compress", "batch-images", "batch-rotate",
  "batch-crop", "image-combine", "contact-sheet", "screenshot-stitch-vertical",
  "screenshot-stitch-horizontal", "sprite-sheet-generator", "gif-maker",
  "gif-maker-media", "gif-frames", "images-to-pdf", "pdf-to-images", "pdf-images",
  "video-to-gif",
]);
const FOLDER_INPUT = new Set(["batch-images", "folder-inspector", "file-size-analyzer", "duplicate-files"]);
const PDF_TEXT_INPUT = new Set(["text-to-pdf", "markdown-to-pdf", "docx-to-pdf", "pptx-to-pdf", "html-to-pdf"]);
const PDF_MULTI = new Set(["pdf-merge", "pdf-interleave", "pdf-n-up", "pdf-booklet"]);
const DEV_NO_INPUT = new Set([
  "http-status", "http-headers-reference", "mime-lookup", "ascii-table", "browser-info",
  "keyboard-tester", "git-commands", "uuid-generator", "nanoid-generator",
  "random-string", "secret-generator", "key-pair-generator", "ssh-key-generator",
  "rsa-key-generator", "totp-generator", "exif-viewer", "code-to-image", "og-image-maker",
]);
const DESIGN_FILE = new Set(["svg-tools", "svg-optimizer", "svg-inspector", "svg-to-png", "font-inspector"]);
const FILES_FOLDER = new Set(["folder-inspector", "file-size-analyzer", "duplicate-files", "batch-images"]);
const FILES_MULTI = new Set(["zip-create", "file-compare"]);
const UTIL_TEXT = new Set([
  "qr-generator", "barcode-generator", "ean-barcode", "upc-barcode", "random-picker",
  "qr-scanner", "wifi-qr", "vcard-qr",
]);
const SOCIAL_TEXT = new Set([
  "social-character-counter", "caption-formatter", "line-break-formatter",
  "hashtag-formatter", "thread-splitter",
]);
const SECURITY_TEXT = new Set([
  "text-redactor", "encrypt-text", "decrypt-text", "jwt-decoder", "jwt-generator",
  "jwt-inspect", "totp-generator",
]);
const MEDIA_NO_INPUT = new Set([
  "tone-generator", "noise-generator", "frequency-sweep", "binaural-beats",
  "dtmf-generator", "metronome",
]);
const MEDIA_AUDIO = new Set([
  "audio-inspector", "audio-waveform", "audio-spectrogram", "audio-trimmer", "audio-volume",
  "audio-fade", "audio-speed", "audio-tempo", "audio-pitch", "reverse-audio",
  "normalize-audio", "remove-silence", "stereo-to-mono", "audio-converter", "audio-joiner",
  "extract-audio", "voice-recorder", "tone-generator", "noise-generator",
  "frequency-sweep", "binaural-beats", "dtmf-generator", "metronome",
]);
const MEDIA_VIDEO = new Set([
  "video-inspector", "video-frames", "video-thumbnails", "video-trim", "video-crop",
  "video-compress", "video-resize", "mute-video", "video-rotate", "video-speed",
  "video-converter", "video-to-gif", "screen-recorder", "webcam-recorder",
]);
const DOC_GEN = new Set([
  "invoice-generator", "receipt-generator", "quote-generator", "bill-generator",
  "expense-report", "packing-slip", "invoice-hours", "purchase-order",
  "proforma-invoice", "credit-note",
]);
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "into", "your", "you", "any", "all", "one",
  "out", "that", "this", "are", "was", "not", "per", "its", "how", "what", "then",
  "each", "every", "between", "without", "some", "more", "than", "use", "using",
]);

function inputFor(slug, cat) {
  if (slug === "file-hash") return "file";
  if (cat === "images") {
    if (slug === "webcam-photo") return "camera";
    if (FOLDER_INPUT.has(slug)) return "folder";
    if (MULTI_IMAGES.has(slug)) return "files";
    if (NO_INPUT_IMAGES.has(slug)) return "none";
    return "file";
  }
  if (cat === "pdf") {
    if (PDF_TEXT_INPUT.has(slug)) return "text";
    if (PDF_MULTI.has(slug)) return "files";
    return "file";
  }
  if (cat === "data" || cat === "text") return "text";
  if (cat === "developer") return DEV_NO_INPUT.has(slug) ? "none" : "text";
  if (cat === "design") return DESIGN_FILE.has(slug) ? "file" : "none";
  if (cat === "files") {
    if (FILES_FOLDER.has(slug)) return "folder";
    if (FILES_MULTI.has(slug)) return "files";
    return "file";
  }
  if (cat === "utilities") return UTIL_TEXT.has(slug) ? "text" : "none";
  if (cat === "business") return "none";
  if (cat === "social") return SOCIAL_TEXT.has(slug) ? "text" : "file";
  if (cat === "security") return SECURITY_TEXT.has(slug) ? "text" : "none";
  if (cat === "media") {
    if (slug === "webcam-photo") return "camera";
    if (slug === "webcam-recorder") return "camera";
    if (slug === "voice-recorder") return "microphone";
    if (slug === "screen-recorder") return "screen";
    if (MEDIA_NO_INPUT.has(slug)) return "none";
    return "file";
  }
  return "none";
}

function acceptsFor(slug, cat, input) {
  if (input === "folder") return ["*/*"];
  if (input === "files") {
    if (cat === "images") return ["image/*"];
    if (cat === "pdf") return ["application/pdf"];
    return ["*/*"];
  }
  if (input === "file") {
    if (cat === "images") {
      if (slug.startsWith("svg-") || slug === "svg-tools") return ["image/svg+xml", ".svg"];
      return ["image/*"];
    }
    if (cat === "pdf") return ["application/pdf"];
    if (cat === "design") return ["image/svg+xml", ".svg", ".woff", ".woff2", ".ttf"];
    if (cat === "files") return slug.startsWith("zip") ? [".zip"] : ["*/*"];
    if (cat === "media") return MEDIA_AUDIO.has(slug) ? ["audio/*"] : ["video/*"];
    if (cat === "utilities") return [".png", ".jpg", ".jpeg", ".webp"];
    return ["*/*"];
  }
  if (input === "text" && cat === "pdf") {
    if (slug === "docx-to-pdf") return [".docx"];
    if (slug === "pptx-to-pdf") return [".pptx"];
    if (slug === "html-to-pdf") return [".html", ".htm"];
    return [".txt", ".md"];
  }
  return undefined;
}

function previewFor(slug, cat) {
  if (cat === "images") {
    if (["image-metadata", "image-dimensions", "exif-viewer", "image-compare"].includes(slug)) return "text";
    return "image";
  }
  if (cat === "pdf") {
    if (["pdf-to-images", "pdf-to-jpg", "pdf-to-png", "pdf-to-webp", "pdf-images", "pdf-screenshot"].includes(slug)) return "image";
    if (slug.startsWith("pdf-to-text") || slug === "pdf-word-counter" || slug.startsWith("pdf-page") || slug.includes("inspect") || slug.includes("fonts") || slug.includes("version") || slug.includes("metadata") || slug.includes("structure") || slug.includes("attachments") || slug.includes("color-space") || slug.includes("size-analyzer")) return "text";
    return "pdf";
  }
  if (cat === "data") {
    if (slug === "csv-chart") return "chart";
    if (slug.startsWith("json-") && !slug.startsWith("json-to-csv")) return "text";
    return "table";
  }
  if (cat === "developer") {
    if (slug.includes("playground") || slug.startsWith("css-") || slug.startsWith("html-") && !slug.startsWith("html-codec")) return "html";
    if (slug === "diff-checker") return "diff";
    if (DEV_NO_INPUT.has(slug) && !slug.startsWith("exif") && slug !== "code-to-image" && slug !== "og-image-maker") return "none";
    return "text";
  }
  if (cat === "text") {
    if (["markdown-to-html", "markdown-preview"].includes(slug)) return "html";
    if (slug.includes("diff")) return "diff";
    return "text";
  }
  if (cat === "design") {
    if (slug.startsWith("svg-") && slug !== "svg-to-png") return "code";
    if (slug === "svg-to-png") return "image";
    if (["color-tools", "contrast-checker", "palette-generator", "color-extractor", "image-palette"].includes(slug)) return "color";
    if (slug.startsWith("css-") || ["border-radius", "type-scale", "spacing-calculator", "glassmorphism-generator", "neumorphism-generator", "neo-brutalism-generator", "responsive-font-calculator"].includes(slug)) return "code";
    return "none";
  }
  if (cat === "files") {
    if (slug.startsWith("zip")) return "table";
    if (["file-inspector", "hex-viewer"].includes(slug)) return "text";
    return "none";
  }
  if (cat === "utilities") {
    if (slug.startsWith("qr-") || slug === "wifi-qr" || slug === "vcard-qr" || slug === "qr-scanner" || slug.includes("barcode")) return "image";
    return "text";
  }
  if (cat === "business") return DOC_GEN.has(slug) ? "pdf" : "text";
  if (cat === "social") return SOCIAL_TEXT.has(slug) ? "text" : "image";
  if (cat === "security") return slug.startsWith("exif") ? "image" : "text";
  if (cat === "media") {
    if (MEDIA_AUDIO.has(slug)) return "audio";
    if (MEDIA_VIDEO.has(slug)) return "video";
    return "image";
  }
  return "none";
}

function exportsFor(slug, cat) {
  if (cat === "images") {
    if (/-(?:webp|avif|gif|ico|svg)$/.test(slug) || slug === "text-favicon") {
      if (slug.endsWith("webp")) return ["webp"];
      if (slug.endsWith("avif")) return ["avif"];
      if (slug.endsWith("gif")) return ["gif"];
      if (slug.endsWith("svg")) return ["svg"];
      return ["ico", "png"];
    }
    if (slug.endsWith("-jpeg") || slug.endsWith("-jpg")) return ["jpeg"];
    if (slug === "images-to-pdf") return ["pdf"];
    if (slug === "image-to-base64") return ["txt"];
    if (slug.includes("metadata") || slug === "image-dimensions" || slug === "exif-viewer") return ["json"];
    return ["png"];
  }
  if (cat === "pdf") {
    if (["pdf-to-images", "pdf-to-jpg", "pdf-to-png", "pdf-to-webp", "pdf-images", "pdf-screenshot"].includes(slug)) return ["png", "jpeg", "webp"];
    if (slug === "pdf-to-text" || slug === "pdf-word-counter") return ["txt"];
    if (slug === "pdf-to-html") return ["html"];
    if (slug.startsWith("pdf-page") || slug.includes("inspect") || slug.includes("fonts") || slug.includes("version") || slug.includes("structure") || slug.includes("attachments") || slug.includes("color-space")) return ["json"];
    return ["pdf"];
  }
  if (cat === "data") {
    if (slug === "csv-chart") return ["png", "svg"];
    if (slug.startsWith("json-") && !slug.startsWith("json-to-csv")) return ["json"];
    if (slug.startsWith("statistics") || slug === "standard-deviation" || slug === "percentile-calculator") return ["json", "csv"];
    return ["csv", "json"];
  }
  if (cat === "developer") {
    if (slug === "http-client") return ["json"];
    if (["http-status", "http-headers-reference", "ascii-table", "mime-lookup", "git-commands", "browser-info", "keyboard-tester"].includes(slug)) return [];
    if (slug.includes("playground")) return ["html"];
    if (slug === "image-to-base64" || slug === "code-to-image" || slug === "og-image-maker") return slug === "code-to-image" || slug === "og-image-maker" ? ["png"] : ["txt"];
    if (slug === "hex-viewer" || slug === "file-hash") return ["txt", "json"];
    return ["txt"];
  }
  if (cat === "text") {
    if (slug === "markdown-to-html" || slug === "markdown-preview") return ["html"];
    if (slug.startsWith("markdown-editor")) return ["md", "html"];
    return ["txt"];
  }
  if (cat === "design") {
    if (slug === "svg-to-png") return ["png"];
    if (slug.startsWith("svg-")) return ["svg"];
    return ["txt"];
  }
  if (cat === "files") {
    if (slug.startsWith("zip")) return ["zip"];
    if (slug === "encrypt-file" || slug === "decrypt-file") return ["blob"];
    if (slug === "file-inspector" || slug === "file-type-detector" || slug === "folder-inspector") return ["json"];
    return ["blob"];
  }
  if (cat === "utilities") {
    if (slug.startsWith("qr-") || slug === "wifi-qr" || slug === "vcard-qr" || slug.includes("barcode")) return ["png", "svg"];
    return ["txt"];
  }
  if (cat === "business") return DOC_GEN.has(slug) ? ["pdf", "html"] : ["txt"];
  if (cat === "social") return SOCIAL_TEXT.has(slug) ? ["txt"] : ["png"];
  if (cat === "security") {
    if (slug === "encrypt-file" || slug === "decrypt-file") return ["blob"];
    return ["txt"];
  }
  if (cat === "media") {
    if (MEDIA_AUDIO.has(slug)) return ["wav"];
    if (MEDIA_VIDEO.has(slug)) return ["webm", "mp4"];
    if (slug.includes("gif")) return ["gif"];
    if (["audio-inspector", "video-inspector"].includes(slug)) return ["json"];
    return ["png"];
  }
  return ["txt"];
}

function keywordsFor(name, slug, description) {
  const raw = `${name} ${slug.replace(/-/g, " ")} ${description}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  const out = [];
  for (const w of raw) if (!out.includes(w) && !out.includes(w.replace(/s$/, ""))) out.push(w);
  return out.slice(0, 8);
}

const OWNER_PREFIX = {
  images: "images-design", design: "images-design", pdf: "pdf-files-security",
  files: "pdf-files-security", security: "pdf-files-security",
  data: "text-data-dev", developer: "text-data-dev", text: "text-data-dev",
  utilities: "media-utils-business-social", business: "media-utils-business-social",
  social: "media-utils-business-social", media: "media-utils-business-social",
};
const OWNER_OVERRIDE = new Map(Object.entries({
  "pdf-to-images": "pdf-files-security", "pdf-images": "pdf-files-security",
  "password-generator": "pdf-files-security", "passphrase-generator": "pdf-files-security",
  "random-string": "pdf-files-security", "secret-generator": "pdf-files-security",
  "random-hex": "pdf-files-security", "random-base64": "pdf-files-security",
  "pin-generator": "pdf-files-security", "hash-generator": "pdf-files-security",
  "uuid-generator": "pdf-files-security", "nanoid-generator": "pdf-files-security",
  "file-hash": "pdf-files-security", "text-redactor": "pdf-files-security",
  "jwt-decoder": "pdf-files-security", "jwt-generator": "pdf-files-security",
  "jwt-inspect": "pdf-files-security", "totp-generator": "pdf-files-security",
  "key-pair-generator": "pdf-files-security", "ssh-key-generator": "pdf-files-security",
  "rsa-key-generator": "pdf-files-security", "encrypt-text": "pdf-files-security",
  "decrypt-text": "pdf-files-security", "encrypt-file": "pdf-files-security",
  "decrypt-file": "pdf-files-security", "zip-tool": "pdf-files-security",
  "zip-create": "pdf-files-security", "zip-browser": "pdf-files-security",
  "code-to-image": "images-design", "og-image-maker": "images-design",
  "gif-maker": "images-design", "gif-maker-media": "images-design",
  "color-tools": "images-design", "contrast-checker": "images-design",
  "clamp-generator": "images-design", "px-to-rem": "images-design",
  "viewport-calculator": "images-design", "grid-calculator": "images-design",
  "golden-ratio": "images-design", "number-base-converter": "images-design",
  "css-pattern-generator": "images-design", "css-noise-generator": "images-design",
  "background-generator": "images-design", "mesh-gradient-generator": "images-design",
  "pattern-generator": "images-design", "noise-texture-generator": "images-design",
  "gradient-generator": "images-design", "aspect-ratio": "images-design",
  "dpi-calculator": "images-design", "resolution-calculator": "images-design",
  "meme-generator": "images-design", "add-caption": "images-design",
  "timezone-converter": "text-data-dev",
  "social-character-counter": "text-data-dev", "average-calculator": "text-data-dev",
  "weighted-average": "text-data-dev",
}));

function ownerFor(slug, primary) {
  if (OWNER_OVERRIDE.has(slug)) return OWNER_OVERRIDE.get(slug);
  if (slug.startsWith("pdf-") || slug.startsWith("file-")) return "pdf-files-security";
  return OWNER_PREFIX[primary] ?? "media-utils-business-social";
}

async function readSourceData() {
  const catalog = JSON.parse(await readFile(CATALOG_URL, "utf8"));
  const md = await readFile(RESEARCH_URL, "utf8");
  const lines = md.split("\n");
  let cat = null;
  const entries = [];
  const re = /^(.+?) — ([a-z0-9]+(?:-[a-z0-9]+)*) — (.+)$/;
  for (const line of lines) {
    const h = line.match(/^### (.+?) \((\d+)\)/);
    if (h) { cat = h[1].toLowerCase(); continue; }
    if (line.startsWith("## ")) { cat = null; continue; }
    if (cat && cat !== "career") {
      const m = line.match(re);
      if (m) entries.push({ cat, name: m[1].trim(), slug: m[2], description: m[3].trim() });
    }
  }
  if (entries.length !== 694) throw new Error(`Expected 694 research entries, got ${entries.length}.`);
  const copy = new Map();
  for (const e of entries) if (!copy.has(e.slug)) copy.set(e.slug, e);
  const cats = new Map();
  for (const row of catalog) {
    if (!CATEGORY_IDS.includes(row.category)) throw new Error(`Unknown source category: ${row.category}`);
    const slug = row.id.slice(row.category.length + 1);
    if (!cats.has(slug)) cats.set(slug, []);
    cats.get(slug).push(row.category);
  }
  if (catalog.length !== 694 || cats.size !== 546) {
    throw new Error(`Source catalog drift: ${catalog.length} rows, ${cats.size} slugs.`);
  }
  for (const slug of cats.keys()) if (!copy.has(slug)) throw new Error(`No research copy for ${slug}.`);
  for (const slug of copy.keys()) if (!cats.has(slug)) throw new Error(`No source row for ${slug}.`);
  return { copy, cats };
}

const FEATURED_IDS = [
  "photo-editor", "image-compress", "image-convert", "pdf-merge", "pdf-split",
  "pdf-compress", "csv-studio", "json-formatter", "password-generator",
  "unit-converter", "zip-create", "word-counter",
];
const MOST_USED_IDS = [
  "photo-editor", "image-compress", "image-convert", "pdf-merge", "pdf-editor",
  "pdf-compress", "pdf-split", "pdf-unlock", "json-formatter", "regex-tester",
  "diff-checker", "qr-generator", "password-generator", "uuid-generator",
  "base64", "timestamp-converter",
];
const POPULAR_IDS = [...new Set([...FEATURED_IDS, ...MOST_USED_IDS])];

export function buildCatalogData() {
  const { copy, cats } = readSourceDataSync();
  const implBySlug = new Map();
  const familyBySlug = new Map();
  for (const family of FAMILIES) {
    for (const slug of family.slugs) {
      if (implBySlug.has(slug)) throw new Error(`Slug in two families: ${slug}`);
      implBySlug.set(slug, family.impl);
      familyBySlug.set(slug, family);
    }
  }
  const tools = [];
  const slugList = [...cats.keys()];
  for (const slug of slugList) {
    const sourceCats = cats.get(slug);
    const primary = sourceCats[0];
    const alsoIn = sourceCats.slice(1);
    const info = copy.get(slug);
    const family = familyBySlug.get(slug);
    const impl = implBySlug.get(slug) ?? slug;
    const preset = family ? presetFor(family.mode, slug) : undefined;
    if (impl !== slug && (!preset || Object.keys(preset).length === 0)) {
      throw new Error(`Alias ${slug} -> ${impl} has no preset.`);
    }
    const input = inputFor(slug, primary);
    const keywords = keywordsFor(info.name, slug, info.description);
    const tool = {
      id: slug,
      name: info.name,
      description: info.description,
      category: primary,
      ...(alsoIn.length ? { alsoIn } : {}),
      keywords,
      input,
      ...(acceptsFor(slug, primary, input) ? { accepts: acceptsFor(slug, primary, input) } : {}),
      ...(input === "files" || input === "folder" ? { multiple: true } : {}),
      impl,
      ...(preset ? { preset } : {}),
      ...(family?.opts && OPTIONS[family.opts]?.length ? { options: family.opts } : {}),
      preview: previewFor(slug, primary),
      exports: exportsFor(slug, primary),
      ...(FEATURED_IDS.includes(slug) ? { featured: true, quick: true } : {}),
      ...(POPULAR_IDS.includes(slug) ? { popular: true } : {}),
    };
    tool._owner = family?.owner ?? ownerFor(slug, primary);
    tools.push(tool);
  }
  return { tools, families: FAMILIES, cats, copy };
}

// buildCatalogData is synchronous in the generator; the async reader is only
// used by validation. Keep one implementation by caching a sync read.
function readSourceDataSync() {
  if (!readSourceDataSync.cache) {
    const fs = requireFsSync();
    const catalog = JSON.parse(fs.readFileSync(fileURLToPath(CATALOG_URL), "utf8"));
    const md = fs.readFileSync(fileURLToPath(RESEARCH_URL), "utf8");
    const lines = md.split("\n");
    let cat = null;
    const entries = [];
    const re = /^(.+?) — ([a-z0-9]+(?:-[a-z0-9]+)*) — (.+)$/;
    for (const line of lines) {
      const h = line.match(/^### (.+?) \((\d+)\)/);
      if (h) { cat = h[1].toLowerCase(); continue; }
      if (line.startsWith("## ")) { cat = null; continue; }
      if (cat && cat !== "career") {
        const m = line.match(re);
        if (m) entries.push({ cat, name: m[1].trim(), slug: m[2], description: m[3].trim() });
      }
    }
    if (entries.length !== 694) throw new Error(`Expected 694 research entries, got ${entries.length}.`);
    const copy = new Map();
    for (const e of entries) if (!copy.has(e.slug)) copy.set(e.slug, e);
    const cats = new Map();
    for (const row of catalog) {
      if (!CATEGORY_IDS.includes(row.category)) throw new Error(`Unknown source category: ${row.category}`);
      const slug = row.id.slice(row.category.length + 1);
      if (!cats.has(slug)) cats.set(slug, []);
      cats.get(slug).push(row.category);
    }
    if (catalog.length !== 694 || cats.size !== 546) throw new Error("Source catalog drift.");
    for (const slug of cats.keys()) if (!copy.has(slug)) throw new Error(`No research copy for ${slug}.`);
    readSourceDataSync.cache = { copy, cats };
  }
  return readSourceDataSync.cache;
}

function requireFsSync() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return JSON.parse("{}") && globalThis.__catalogFs;
}

import fsSync from "node:fs";
globalThis.__catalogFs = fsSync;

function q(value) { return JSON.stringify(value); }

function emitRegistry(data) {
  const { tools } = data;
  const counts = {};
  for (const id of CATEGORY_IDS) counts[id] = 0;
  for (const row of tools) {
    counts[row.category]++;
    for (const c of row.alsoIn ?? []) counts[c]++;
  }
  const meta = CATEGORY_IDS.map((id, index) => {
    const [description, accent, tint] = META[id];
    return `  { id: ${q(id)}, label: ${q(LABELS[id])}, description: ${q(description)}, count: ${counts[id]}, index: ${index}, accent: ${q(accent)}, tint: ${q(tint)} }`;
  }).join(",\n");
  const optionLines = Object.entries(OPTIONS)
    .filter(([key]) => key !== "pdfMergeExtra")
    .map(([key, value]) => `  ${key}: ${q(value)}`)
    .join(",\n");
  const toolLines = tools.map((t) => {
    const parts = [
      `id:${q(t.id)}`, `name:${q(t.name)}`, `description:${q(t.description)}`,
      `category:${q(t.category)}`,
      ...(t.alsoIn?.length ? [`alsoIn:${q(t.alsoIn)}`] : []),
      `keywords:${q(t.keywords)}`, `input:${q(t.input)}`,
      ...(t.accepts ? [`accepts:${q(t.accepts)}`] : []),
      ...(t.multiple ? ["multiple:true"] : []),
      `impl:${q(t.impl)}`,
      ...(t.preset ? [`preset:${q(t.preset)}`] : []),
      ...(t.options ? [`options:O.${t.options}`] : []),
      `preview:${q(t.preview)}`, `exports:${q(t.exports)}`,
      ...(t.featured ? ["featured:true", "quick:true"] : []),
      ...(t.popular ? ["popular:true"] : []),
    ];
    return `  { ${parts.join(",")} },`;
  }).join("\n");
  const implIds = [...new Set(tools.map((t) => t.impl))].sort();
  const source = `// GENERATED by scripts/validate-catalog.mjs --generate. Do not edit by hand.
// Source data: src/sourceCatalog.json + reports/jellykit-research.md.
import type { CategoryId, CategoryMeta, ToolSpec } from "./types";

export const CATEGORY_ORDER: CategoryId[] = ${q(CATEGORY_IDS)};

export const CATEGORY_META: CategoryMeta[] = [
${meta},
];

const O: Record<string, ToolSpec["options"]> = {
${optionLines},
};

export const TOOLS: ToolSpec[] = [
${toolLines}
];

export const TOOL_BY_ID = new Map<string, ToolSpec>(TOOLS.map((tool) => [tool.id, tool]));

export function findTool(id: string): ToolSpec | undefined {
  return TOOL_BY_ID.get(id);
}

export function toolsForCategory(id: CategoryId): ToolSpec[] {
  return TOOLS.filter((tool) => tool.category === id || (tool.alsoIn ?? []).includes(id));
}

export function toolsForCategorySorted(id: CategoryId): ToolSpec[] {
  return toolsForCategory(id).slice().sort((a, b) => {
    const score = (tool: ToolSpec) => (tool.featured ? 2 : tool.popular ? 1 : 0);
    return score(b) - score(a) || a.name.localeCompare(b.name);
  });
}

export const ALL_IMPL_IDS: string[] = ${q(implIds)};

export const FEATURED_IDS: string[] = ${q(FEATURED_IDS)};

export const MOST_USED_IDS: string[] = ${q(MOST_USED_IDS)};

export const POPULAR_IDS: string[] = ${q(POPULAR_IDS)};
`;
  return { source, counts, implIds };
}

function emitImplMap(data, implIds) {
  const lines = [
    "# Implementation map (generated)",
    "",
    "Source of truth: `src/core/registry.ts`. Regenerate with `node scripts/validate-catalog.mjs --generate`.",
    "Each impl id maps to exactly one module basename under `src/features/<owner>/<impl-id>.ts`.",
    "An impl may be owned by one agent only; cross-category aliases share that module.",
    "",
    `Distinct impl ids: ${implIds.length}. Tools: ${data.tools.length}.`,
    "",
    "## By owner",
    "",
  ];
  for (const owner of ["images-design", "text-data-dev", "pdf-files-security", "media-utils-business-social"]) {
    const ids = implIds.filter((id) => data.tools.find((t) => t.impl === id)?._owner === owner);
    lines.push(`### ${owner} (${ids.length} modules)`, "");
    lines.push(ids.map((id) => `\`${id}\``).join(", "), "");
  }
  lines.push("## Full impl-family mapping", "", "| Impl id | Owner | Aliases (canonical slug = impl id when alone) |", "| --- | --- | --- |");
  for (const id of implIds) {
    const members = data.tools.filter((t) => t.impl === id);
    const owner = members[0]._owner;
    const aliases = members.map((t) => t.id === id ? `**${t.id}**` : `${t.id} \`${q(t.preset ?? {})}\``).join(", ");
    lines.push(`| \`${id}\` | ${owner} | ${aliases} |`);
  }
  lines.push("", "## Do-not-create list (cross-category aliases)", "");
  const cross = data.tools.filter((t) => t.impl !== t.id);
  for (const t of cross) {
    lines.push(`- \`${t.id}\` → \`${t.impl}\` (${t._owner}); preset ${q(t.preset)}`);
  }
  lines.push("");
  return lines.join("\n");
}

// TypeScript 7 keeps type annotations but no longer exposes transpileModule.
// The generated registry uses a fixed, small set of annotations; strip them
// deterministically so Node can evaluate the same source the app compiles.
export function stripRegistryTypes(source) {
  return source
    .replace(/^import type .*;\n/gm, "")
    .replace(/: CategoryId\[\]/g, "")
    .replace(/: CategoryMeta\[\]/g, "")
    .replace(/: Record<string, ToolSpec\["options"\]>/g, "")
    .replace(/: ToolSpec\[\]/g, "")
    .replace(/new Map<string, ToolSpec>\(/g, "new Map(")
    .replace(/\(id: string\): ToolSpec \| undefined/g, "(id)")
    .replace(/\(id: CategoryId\)/g, "(id)")
    .replace(/\(tool: ToolSpec\)/g, "(tool)")
    .replace(/\(a: ToolSpec, b: ToolSpec\)/g, "(a, b)")
    .replace(/: string\[\]/g, "");
}

export async function loadRegistry() {
  const source = await readFile(REGISTRY_URL, "utf8");
  const js = stripRegistryTypes(source);
  if (/: (ToolSpec|CategoryId|CategoryMeta|string)\b/.test(js)) {
    throw new Error("Registry has an unexpected type annotation; extend stripRegistryTypes.");
  }
  const url = `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
  return import(url);
}

function check(condition, message, errors) {
  if (!condition) errors.push(message);
}

export async function validate() {
  const errors = [];
  const warnings = [];
  const registry = await loadRegistry();
  const { TOOLS, TOOL_BY_ID, CATEGORY_META, CATEGORY_ORDER, ALL_IMPL_IDS,
    FEATURED_IDS, MOST_USED_IDS, POPULAR_IDS } = registry;

  check(Array.isArray(TOOLS) && TOOLS.length === 546, `Expected 546 tools, got ${TOOLS?.length}`, errors);
  check(TOOL_BY_ID instanceof Map && TOOL_BY_ID.size === TOOLS.length, "TOOL_BY_ID does not cover all tools", errors);
  const ids = new Set();
  for (const t of TOOLS) {
    check(!ids.has(t.id), `Duplicate tool id: ${t.id}`, errors);
    ids.add(t.id);
    check(typeof t.name === "string" && t.name.length > 1, `Bad name: ${t.id}`, errors);
    check(typeof t.description === "string" && t.description.length >= 12, `Short description: ${t.id}`, errors);
    const placeholder = /^(todo|tbd|description|placeholder|coming soon|n\/a|none|tool)$/i.test(t.description.trim())
      || /runs locally in your browser/i.test(t.description)
      || /\b(placeholder|sample|dummy) description\b/i.test(t.description)
      || /lorem ipsum/i.test(t.description);
    check(!placeholder, `Placeholder description: ${t.id} -> ${t.description}`, errors);
    check(CATEGORY_IDS.includes(t.category), `Unknown category: ${t.id} -> ${t.category}`, errors);
    for (const c of t.alsoIn ?? []) check(CATEGORY_IDS.includes(c), `Unknown alsoIn category: ${t.id} -> ${c}`, errors);
    check(Array.isArray(t.keywords) && t.keywords.length > 0, `Missing keywords: ${t.id}`, errors);
    check(["text", "file", "files", "folder", "camera", "microphone", "screen", "none"].includes(t.input), `Bad input: ${t.id}`, errors);
    check(["none", "text", "html", "image", "pdf", "table", "chart", "code", "diff", "color", "audio", "video", "mixed"].includes(t.preview), `Bad preview: ${t.id}`, errors);
    check(Array.isArray(t.exports), `Missing exports: ${t.id}`, errors);
    for (const e of t.exports ?? []) check(typeof e === "string", `Bad export: ${t.id}`, errors);
    check(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(t.impl) && t.impl.length <= 48, `Bad impl id: ${t.id} -> ${t.impl}`, errors);
    if (t.preset !== undefined) {
      check(t.preset && typeof t.preset === "object" && !Array.isArray(t.preset), `Preset is not an object: ${t.id}`, errors);
      for (const [key, value] of Object.entries(t.preset ?? {})) {
        check(key.length > 0 && /^[a-zA-Z][a-zA-Z0-9]*$/.test(key), `Bad preset key: ${t.id} -> ${key}`, errors);
        check(value !== null && value !== undefined && ["string", "number", "boolean"].includes(typeof value)
          || Array.isArray(value) && value.every((v) => ["string", "number", "boolean"].includes(typeof v)),
        `Bad preset value: ${t.id} -> ${key}`, errors);
      }
      check(Object.keys(t.preset ?? {}).length > 0, `Empty preset: ${t.id}`, errors);
    }
    if (t.impl !== t.id) check(!!t.preset && Object.keys(t.preset).length > 0, `Alias without preset: ${t.id} -> ${t.impl}`, errors);
    for (const o of t.options ?? []) {
      check(typeof o.key === "string" && typeof o.label === "string" && typeof o.type === "string", `Bad option: ${t.id}`, errors);
    }
    check(findToolSafe(registry, t.id) === t, `findTool mismatch: ${t.id}`, errors);
  }

  const researchCopy = new Map();
  const md = await readFile(RESEARCH_URL, "utf8");
  let cat = null;
  for (const line of md.split("\n")) {
    const h = line.match(/^### (.+?) \((\d+)\)/);
    if (h) { cat = h[1].toLowerCase(); continue; }
    if (line.startsWith("## ")) { cat = null; continue; }
    if (cat && cat !== "career") {
      const m = line.match(/^(.+?) — ([a-z0-9]+(?:-[a-z0-9]+)*) — (.+)$/);
      if (m) {
        if (!researchCopy.has(m[2])) researchCopy.set(m[2], { name: m[1].trim(), description: m[3].trim() });
      }
    }
  }
  for (const t of TOOLS) {
    const expected = researchCopy.get(t.id);
    check(!!expected, `Tool not in research report: ${t.id}`, errors);
    if (expected) {
      check(t.name === expected.name, `Name copy mismatch: ${t.id} -> ${t.name} != ${expected.name}`, errors);
      check(t.description === expected.description, `Description copy mismatch: ${t.id}`, errors);
    }
  }

  const source = JSON.parse(await readFile(CATALOG_URL, "utf8"));
  const sourceCats = new Map();
  for (const row of source) {
    const slug = row.id.slice(row.category.length + 1);
    if (!sourceCats.has(slug)) sourceCats.set(slug, []);
    sourceCats.get(slug).push(row.category);
  }
  for (const [slug, cats] of sourceCats) {
    const t = registry.findTool(slug);
    check(!!t, `Missing tool for source slug: ${slug}`, errors);
    if (t) {
      check(t.category === cats[0], `Primary category mismatch: ${slug}`, errors);
      check(JSON.stringify(t.alsoIn ?? []) === JSON.stringify(cats.slice(1)), `alsoIn mismatch: ${slug}`, errors);
    }
  }

  check(CATEGORY_ORDER.length === 13 && CATEGORY_ORDER.every((c, i) => c === CATEGORY_IDS[i]), "CATEGORY_ORDER mismatch", errors);
  check(CATEGORY_META.length === 13, `Expected 13 categories, got ${CATEGORY_META.length}`, errors);
  for (const meta of CATEGORY_META) {
    const count = TOOLS.filter((t) => t.category === meta.id || (t.alsoIn ?? []).includes(meta.id)).length;
    check(meta.count === count, `Category count mismatch: ${meta.id} meta ${meta.count} vs ${count}`, errors);
    check(meta.count === RESEARCH_COUNTS[meta.id], `Research count mismatch: ${meta.id} ${meta.count} != ${RESEARCH_COUNTS[meta.id]}`, errors);
    check(typeof meta.index === "number" && typeof meta.accent === "string" && typeof meta.tint === "string", `Bad category meta: ${meta.id}`, errors);
  }
  check(FEATURED_IDS.length === 12 && FEATURED_IDS.every((id) => registry.findTool(id)), "Bad FEATURED_IDS", errors);
  check(MOST_USED_IDS.length === 16 && MOST_USED_IDS.every((id) => registry.findTool(id)), "Bad MOST_USED_IDS", errors);
  check(new Set(POPULAR_IDS).size === POPULAR_IDS.length && POPULAR_IDS.every((id) => registry.findTool(id)), "Bad POPULAR_IDS", errors);
  const implIds = [...new Set(TOOLS.map((t) => t.impl))].sort();
  check(ALL_IMPL_IDS.length === implIds.length && implIds.every((id, i) => ALL_IMPL_IDS[i] === id), "ALL_IMPL_IDS mismatch", errors);
  check(implIds.length <= 180, `Too many impl ids: ${implIds.length} (target <= 180)`, errors);

  let featureFiles = [];
  try {
    const walk = async (dir) => {
      const out = [];
      for (const entry of await readdir(new URL(dir, new URL("../src/features/", import.meta.url)), { withFileTypes: true })) {
        if (entry.isDirectory()) out.push(...await walk(`${dir}${entry.name}/`));
        else if (entry.name.endsWith(".ts")) out.push(entry.name.replace(/\.ts$/, ""));
      }
      return out;
    };
    featureFiles = await walk("");
  } catch {
    warnings.push("src/features/ not present yet; module-name check skipped.");
  }
  if (featureFiles.length) {
    const present = new Set(featureFiles);
    for (const id of implIds) if (!present.has(id)) warnings.push(`Missing feature module for impl: ${id}`);
  }

  const counts = {};
  for (const meta of CATEGORY_META) counts[meta.id] = meta.count;
  return {
    errors, warnings, counts, implIds,
    aliases: TOOLS.filter((t) => t.impl !== t.id).length,
    tools: TOOLS.length,
  };
}

function findToolSafe(registry, id) {
  return registry.TOOL_BY_ID.get(id);
}

async function generate() {
  const data = buildCatalogData();
  const { source, counts, implIds } = emitRegistry(data);
  await writeFile(REGISTRY_URL, source, "utf8");
  await writeFile(IMPL_MAP_URL, emitImplMap(data, implIds), "utf8");
  console.log(`Generated ${data.tools.length} tools, ${implIds.length} impl ids, ${data.tools.filter((t) => t.impl !== t.id).length} aliases.`);
  console.log("Category counts:", JSON.stringify(counts));
}

async function main() {
  if (process.argv.includes("--generate")) {
    await generate();
    return;
  }
  const result = await validate();
  for (const warning of result.warnings) console.warn(`WARN ${warning}`);
  for (const error of result.errors) console.error(`FAIL ${error}`);
  console.log(`Catalog: ${result.tools} tools, ${result.implIds.length} impl ids, ${result.aliases} aliases.`);
  console.log("Category counts:", JSON.stringify(result.counts));
  if (result.errors.length) {
    console.error(`Validation failed with ${result.errors.length} error(s).`);
    process.exitCode = 1;
  } else {
    console.log(`Validation passed (${result.warnings.length} warning(s)).`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
