import type { CategoryMeta, ToolCategory, ToolDefinition, ToolRunnerId } from "./types";
import sourceCatalog from "./sourceCatalog.json";

export const CATEGORY_META: CategoryMeta[] = [
  { id: "images", label: "Images", description: "Edit, convert, and optimise images locally.", count: 99, accent: "coral" },
  { id: "pdf", label: "PDF", description: "Merge, split, organise, and inspect PDFs.", count: 61, accent: "rose" },
  { id: "data", label: "Data", description: "Explore, clean, chart, and convert structured data.", count: 38, accent: "cyan" },
  { id: "developer", label: "Developer", description: "Format, encode, decode, test, and generate.", count: 134, accent: "blue" },
  { id: "text", label: "Text", description: "Write, clean, count, and transform text.", count: 68, accent: "violet" },
  { id: "design", label: "Design", description: "Build colour, type, CSS, SVG, and layout assets.", count: 45, accent: "amber" },
  { id: "files", label: "Files", description: "Inspect, archive, compare, and analyse files.", count: 17, accent: "slate" },
  { id: "utilities", label: "Utilities", description: "Convert units and solve everyday calculations.", count: 90, accent: "green" },
  { id: "business", label: "Business", description: "Create documents and understand the numbers.", count: 32, accent: "orange" },
  { id: "social", label: "Social", description: "Prepare posts, captions, and platform assets.", count: 33, accent: "pink" },
  { id: "security", label: "Security", description: "Generate, inspect, and protect secrets locally.", count: 36, accent: "red" },
  { id: "media", label: "Media", description: "Inspect, trim, and transform audio and video.", count: 41, accent: "indigo" },
];

type ToolSeed = Omit<ToolDefinition, "id" | "category"> & { id?: string; category?: ToolCategory };

const text = (title: string, description: string, extra: Partial<ToolSeed> = {}): ToolSeed => ({
  title,
  description,
  inputKinds: ["text"],
  runner: "text",
  ...extra,
});

const file = (title: string, description: string, category: ToolCategory, extra: Partial<ToolSeed> = {}): ToolSeed => ({
  title,
  description,
  category,
  inputKinds: ["file"],
  runner: "identity",
  ...extra,
});

const seeds: Record<ToolCategory, ToolSeed[]> = {
  images: [
    file("Photo Editor", "Crop, adjust, filter, annotate, and layer photos.", "images", { featured: true, popular: true }),
    file("Screenshot Studio", "Frame screenshots with backgrounds, shadows, and annotations.", "images", { featured: true }),
    file("Image Compressor", "Make images smaller with a live quality preview.", "images", { featured: true, popular: true }),
    file("Image Converter", "Convert between PNG, JPEG, WebP, and AVIF.", "images", { accepts: ["image/*"], popular: true }),
    file("Image Resizer", "Resize by pixels or percentage with aspect lock.", "images"),
    file("Image Cropper", "Crop to any aspect ratio.", "images"),
    file("Image Rotator", "Rotate, flip, and straighten images.", "images"),
    file("Image Metadata", "Inspect EXIF, GPS, dimensions, and camera details.", "images"),
    file("Remove Metadata", "Strip EXIF and GPS data without re-encoding.", "images"),
    file("Batch Resize", "Resize many images with one set of rules.", "images"),
    file("Batch Converter", "Convert many images to one format.", "images"),
    file("Blur & Redact", "Hide faces, names, and numbers before sharing.", "images"),
    file("Color Extractor", "Pull dominant colours from an image.", "images"),
    file("Image Compare", "Compare two images with a slider or difference view.", "images"),
    file("Watermark Image", "Stamp text across one or many images.", "images"),
    file("Image Filters", "Apply film looks like Noir, Warm, and Matte.", "images"),
    file("GIF Maker", "Create an animated GIF from a sequence of images.", "images"),
    file("Meme Generator", "Add top and bottom text to an image.", "images"),
    file("Image to ASCII Art", "Turn an image into text or coloured HTML.", "images"),
  ],
  pdf: [
    file("PDF Studio", "Organise, annotate, sign, and watermark PDFs.", "pdf", { featured: true, popular: true }),
    file("PDF Editor", "Add text, images, and signatures to a PDF.", "pdf", { popular: true }),
    file("PDF Viewer", "Read PDFs with zoom, search, and page navigation.", "pdf"),
    file("Compress PDF", "Reduce PDF size locally.", "pdf", { featured: true, popular: true }),
    file("Merge PDF", "Combine PDFs in any order.", "pdf", { featured: true, popular: true }),
    file("Split PDF", "Split by ranges, pages, or intervals.", "pdf", { popular: true }),
    file("Extract Pages", "Pick pages and save them as a new PDF.", "pdf"),
    file("Delete Pages", "Remove unwanted pages.", "pdf"),
    file("Reorder Pages", "Drag pages into a new order.", "pdf"),
    file("Rotate Pages", "Rotate individual pages or the whole document.", "pdf"),
    file("PDF Annotator", "Highlight, underline, draw, and comment.", "pdf"),
    file("Sign PDF", "Draw or type a visual signature and place it.", "pdf"),
    file("PDF to Images", "Render pages to PNG or JPEG at any DPI.", "pdf"),
    file("PDF to Text", "Extract the text layer from every page.", "pdf"),
    file("Redact PDF", "Black out text and flatten the redaction permanently.", "pdf"),
    file("PDF Metadata", "View and edit title, author, and document info.", "pdf"),
    file("PDF Compare", "Compare PDFs side by side or with a difference view.", "pdf"),
    file("Protect PDF", "Encrypt a PDF with a password.", "pdf"),
    text("Text to PDF", "Turn plain text into a clean, paginated PDF.", { runner: "pdf" }),
  ],
  data: [
    text("CSV Studio", "Explore, profile, clean, chart, and export tabular data.", { runner: "text", featured: true, popular: true }),
    text("JSON Studio", "Format, validate, explore, and convert JSON.", { runner: "json", featured: true, popular: true }),
    text("CSV Analyzer", "Find column types, statistics, distributions, and outliers.", { runner: "text" }),
    text("CSV Cleaner", "Trim, dedupe, rename, split, and convert columns.", { runner: "text" }),
    text("CSV Charts", "Build bar, line, histogram, scatter, and pie charts.", { runner: "text" }),
    text("Duplicate Row Finder", "Count and remove exact duplicate rows.", { runner: "text" }),
    text("Missing Value Analyzer", "Find empty cells by column.", { runner: "text" }),
    text("Column Splitter", "Split one column by a delimiter.", { runner: "text" }),
    text("JSONPath Tester", "Query JSON with paths and filters.", { runner: "json" }),
    text("JSON to TypeScript", "Generate TypeScript interfaces from a JSON sample.", { runner: "json" }),
    text("Mock Data Generator", "Generate synthetic rows as JSON, CSV, SQL, or TypeScript.", { runner: "text" }),
  ],
  developer: [
    text("Regex Tester", "Match, inspect capture groups, and replace text.", { runner: "regex", featured: true, popular: true }),
    text("Diff Checker", "Compare text, JSON, or code side by side.", { runner: "text", featured: true, popular: true }),
    text("JWT Decoder", "Decode a JWT header and claims locally.", { runner: "text", featured: true }),
    text("JSON Formatter", "Beautify or minify JSON with your indentation.", { runner: "json", popular: true }),
    text("UUID Generator", "Generate UUID v4 and time-ordered IDs.", { runner: "uuid", popular: true }),
    text("Base64 Encoder", "Encode text as Base64 or a data URL.", { runner: "base64", popular: true }),
    text("Base64 Decoder", "Decode Base64 into readable text.", { runner: "base64Decode" }),
    text("URL Encoder", "Percent-encode URLs and parameters.", { runner: "text" }),
    text("URL Decoder", "Decode percent-encoded URLs.", { runner: "text" }),
    text("HTML Encoder", "Escape text as HTML entities.", { runner: "text" }),
    text("Hash Generator", "Create SHA-1, SHA-256, SHA-384, and SHA-512 hashes.", { runner: "hash" }),
    text("Timestamp Converter", "Convert Unix, ISO, and local timestamps.", { runner: "timestamp" }),
    text("SQL Formatter", "Format SQL with readable indentation.", { runner: "text" }),
    text("YAML Formatter", "Validate and format YAML, then convert to JSON.", { runner: "text" }),
    text("XML Formatter", "Format and validate XML.", { runner: "text" }),
    text("Cron Expression Helper", "Explain cron expressions and preview runs.", { runner: "text" }),
    text("HTTP Status Codes", "Look up status code meanings and usage.", { runner: "text" }),
    text("MIME Type Lookup", "Find a MIME type from an extension.", { runner: "text" }),
    text("Browser Info", "Inspect browser features and capabilities.", { runner: "identity", inputKinds: ["none"] }),
    text("Keyboard Inspector", "See key, code, and modifiers for each keypress.", { runner: "identity", inputKinds: ["none"] }),
    text("Text to Binary", "Convert text to 8-bit binary and back.", { runner: "text" }),
    text("Morse Code Translator", "Convert text to Morse code and back.", { runner: "text" }),
    text("JSON Flatten", "Flatten nested objects to dot-path keys.", { runner: "json" }),
    text("JSON Sort Keys", "Alphabetise keys at every level.", { runner: "json" }),
    text("Query String Builder", "Build properly encoded query strings.", { runner: "text" }),
    text("cURL Converter", "Turn cURL commands into fetch, Axios, Python, or Go.", { runner: "text" }),
  ],
  text: [
    text("Markdown Editor", "Write Markdown with a live, sanitised preview.", { runner: "text", featured: true, popular: true }),
    text("Text Cleaner", "Trim, dedupe, sort, and clean messy text.", { runner: "text", featured: true }),
    text("Markdown Preview", "Render Markdown in a focused reading view.", { runner: "text" }),
    text("Text Analyzer", "Count words, sentences, paragraphs, and reading time.", { runner: "text", popular: true }),
    text("Word Counter", "Count words, characters, bytes, and lines.", { runner: "text", popular: true }),
    text("Character Counter", "Count characters with and without spaces.", { runner: "text" }),
    text("Reading Time", "Estimate reading and speaking time.", { runner: "text" }),
    text("Remove Duplicate Lines", "Keep the first copy of every line.", { runner: "text" }),
    text("Sort Lines", "Sort lines alphabetically, naturally, or by length.", { runner: "text" }),
    text("Reverse Lines", "Reverse the order of lines.", { runner: "text" }),
    text("Extract URLs", "Pull every URL from a text block.", { runner: "text" }),
    text("Extract Emails", "Pull email addresses from text.", { runner: "text" }),
    text("Slug Generator", "Create URL-safe slugs from headings.", { runner: "text" }),
    text("Case Converter", "Convert text to sentence, title, camel, or snake case.", { runner: "text" }),
    text("Lorem Ipsum", "Generate placeholder text with a chosen length.", { runner: "text" }),
  ],
  design: [
    text("Color Picker", "Pick and convert HEX, RGB, HSL, HSV, and OKLCH.", { runner: "text", featured: true, popular: true }),
    text("Gradient Generator", "Build linear, radial, and conic CSS gradients.", { runner: "text", featured: true }),
    text("Palette Generator", "Create harmonies, shades, tints, and full scales.", { runner: "text" }),
    text("Shadow Generator", "Build layered CSS box shadows with a live preview.", { runner: "text" }),
    text("Contrast Checker", "Check WCAG contrast for text and UI colours.", { runner: "text", popular: true }),
    text("Type Scale", "Generate a modular typographic scale as CSS.", { runner: "text" }),
    text("Font Pairing", "Preview heading and body font combinations.", { runner: "text" }),
    text("SVG Viewer", "Inspect and preview SVG markup safely.", { runner: "text" }),
    text("SVG Optimizer", "Remove unnecessary SVG markup and metadata.", { runner: "text" }),
    text("CSS Button Generator", "Build accessible buttons with copyable CSS.", { runner: "text" }),
    text("Background Generator", "Create mesh, gradient, noise, and pattern backgrounds.", { runner: "text" }),
  ],
  files: [
    file("File Inspector", "Identify type, signature, metadata, and hex bytes.", "files", { featured: true }),
    file("ZIP Extractor", "Browse and extract files from a ZIP archive.", "files", { featured: true }),
    file("ZIP Creator", "Bundle local files into a ZIP archive.", "files", { featured: true }),
    file("File Type Detector", "Identify a file by its contents, not its name.", "files"),
    file("File Size Analyzer", "See how bytes are distributed in a file.", "files"),
    file("Batch Rename", "Rename a group of files with one pattern.", "files"),
    file("Duplicate Finder", "Compare file hashes to find duplicates.", "files"),
    file("Hex Viewer", "Inspect bytes with offsets and decoded text.", "files"),
    file("File Hash", "Create cryptographic hashes for a file.", "files"),
  ],
  utilities: [
    text("Unit Converter", "Convert length, mass, temperature, data, speed, and more.", { runner: "unit", featured: true, popular: true }),
    text("Compound Interest", "Calculate growth with regular contributions.", { runner: "unit", featured: true }),
    text("Loan Calculator", "Calculate payment, interest, and amortisation.", { runner: "unit" }),
    text("EMI Calculator", "Calculate an equated monthly instalment.", { runner: "unit" }),
    text("Discount Calculator", "Calculate sale price and savings.", { runner: "unit" }),
    text("Tip Calculator", "Split a bill and calculate a tip.", { runner: "unit" }),
    text("Time Zone Converter", "Convert a time between zones.", { runner: "timestamp" }),
    text("Aspect Ratio", "Calculate dimensions for a fixed ratio.", { runner: "unit" }),
    text("DPI Calculator", "Convert pixels, print size, and resolution.", { runner: "unit" }),
    text("Scientific Calculator", "Evaluate common scientific expressions.", { runner: "unit" }),
    text("QR Code Generator", "Generate a QR code from text, a URL, or contact data.", { runner: "text", featured: true }),
  ],
  business: [
    text("Invoice Generator", "Create a professional invoice and download it as PDF.", { runner: "text", featured: true }),
    text("Receipt Generator", "Create a printable payment receipt.", { runner: "text", featured: true }),
    text("Quote Generator", "Create a quote with line items, tax, and discounts.", { runner: "text" }),
    text("Expense Report", "Build an itemised expense report for reimbursement.", { runner: "text" }),
    text("Packing Slip", "Create a shipment contents document without prices.", { runner: "text" }),
    text("Profit Margin", "Calculate margin, markup, and gross profit.", { runner: "unit", popular: true }),
    text("Break-even Calculator", "Calculate units and revenue needed to break even.", { runner: "unit" }),
    text("Salary Calculator", "Compare salary, hourly rate, and take-home estimates.", { runner: "unit" }),
    text("ROI Calculator", "Calculate return on investment.", { runner: "unit" }),
    text("Freelance Rate", "Estimate a sustainable hourly or daily rate.", { runner: "unit" }),
  ],
  social: [
    file("Social Image Maker", "Create images sized for major social platforms.", "social", { featured: true }),
    text("Social Character Counter", "Check limits for X, Instagram, LinkedIn, TikTok, YouTube, and SMS.", { runner: "text", featured: true }),
    text("Caption Formatter", "Format captions with safe line breaks and hashtags.", { runner: "text", featured: true }),
    file("Social Image Resizer", "Fit an image to a platform size with safe areas.", "social"),
    text("Hashtag Extractor", "Pull hashtags from a caption.", { runner: "text" }),
    text("Thread Formatter", "Format a long post into a readable thread.", { runner: "text" }),
    text("UTM Builder", "Build campaign URLs with UTM parameters.", { runner: "text" }),
    text("Meme Caption", "Create a captioned meme from local image data.", { runner: "text" }),
  ],
  security: [
    text("Password Generator", "Generate strong passwords with an entropy estimate.", { runner: "password", featured: true, popular: true }),
    text("Passphrase Generator", "Generate memorable multi-word passphrases.", { runner: "password", featured: true }),
    text("Random String", "Generate random strings from a chosen character set.", { runner: "password" }),
    text("Secret Key Generator", "Create 256-bit keys as hex, Base64, or Base64URL.", { runner: "password" }),
    text("Text Redactor", "Black out emails, phones, cards, and names.", { runner: "text", featured: true }),
    text("Token Inspector", "Inspect JWT claims and expiry locally.", { runner: "text" }),
    file("EXIF Viewer", "See exactly what a photo reveals.", "security"),
    file("EXIF Remover", "Remove location and camera data from a photo.", "security"),
    text("Hash Generator", "Create secure hashes locally.", { runner: "hash" }),
    text("TOTP Generator", "Generate time-based one-time passwords.", { runner: "text" }),
    text("AES-GCM Text Encryptor", "Encrypt text locally with a password.", { runner: "text" }),
  ],
  media: [
    file("Audio Inspector", "Inspect format, duration, sample rate, and tags.", "media", { featured: true }),
    file("Audio Trimmer", "Cut a section of audio and save it as WAV.", "media", { featured: true }),
    file("Video Frame Extractor", "Save frames from a video at any time or interval.", "media", { featured: true }),
    file("Waveform Viewer", "Render an audio waveform image.", "media"),
    file("Video Metadata", "Inspect duration, resolution, and frame preview.", "media"),
    file("Video Thumbnails", "Create a grid of evenly spaced thumbnails.", "media"),
    file("Video to GIF", "Turn a short clip into an animated GIF.", "media"),
    file("Extract Audio", "Save a video's soundtrack as WAV.", "media"),
    file("Trim Video", "Cut a clip out of a video.", "media"),
    file("Compress Video", "Reduce video size by lowering resolution and bitrate.", "media"),
    file("Crop Video", "Crop a video to a platform ratio.", "media"),
    text("Audio Spectrogram", "See frequencies over time.", { runner: "text" }),
  ],
};

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function buildCatalog(): ToolDefinition[] {
  return CATEGORY_META.flatMap(({ id: category }) =>
    seeds[category].map((seed) => ({
      ...seed,
      id: seed.id ?? `${category}-${slugify(seed.title)}`,
      category,
      runner: runnerFor(category, seed.title, seed.runner),
      relatedIds: seed.relatedIds ?? [],
    })),
  );
}

function runnerFor(category: ToolCategory, title: string, fallback: ToolRunnerId): ToolRunnerId {
  if (category === "images") return "image";
  if (category === "pdf") return "pdf";
  if (category === "media") return "media";
  if (category === "data" && /csv|row|column|table|data/i.test(title)) return "csv";
  return fallback;
}

const curatedCatalog = buildCatalog();
const curatedIds = new Set(curatedCatalog.map((tool) => tool.id));
const fileCategories = new Set<ToolCategory>(["images", "pdf", "files", "media"]);
const sourceOnlyCatalog: ToolDefinition[] = (sourceCatalog as Array<{ id: string; category: string; title: string; description: string; runner: string; inputKinds: string[] }>).filter((tool) => !curatedIds.has(tool.id)).map((tool) => ({
  id: tool.id,
  category: tool.category as ToolCategory,
  title: tool.title,
  description: tool.description,
  inputKinds: fileCategories.has(tool.category as ToolCategory) ? ["file"] : ["text"],
  runner: runnerFor(tool.category as ToolCategory, tool.title, "identity"),
  relatedIds: [],
}));

export const TOOL_CATALOG = [...curatedCatalog, ...sourceOnlyCatalog];

const catalogIds = new Set<string>();
for (const tool of TOOL_CATALOG) {
  if (catalogIds.has(tool.id)) throw new Error(`Duplicate tool id: ${tool.id}`);
  if (!tool.title || !tool.description || !tool.runner) throw new Error(`Incomplete tool definition: ${tool.id}`);
  catalogIds.add(tool.id);
}

export const TOOL_BY_ID = new Map(TOOL_CATALOG.map((tool) => [tool.id, tool]));

export function toolsForCategory(category: ToolCategory): ToolDefinition[] {
  return TOOL_CATALOG.filter((tool) => tool.category === category);
}

export function findTool(id: string): ToolDefinition | undefined {
  return TOOL_BY_ID.get(id);
}
