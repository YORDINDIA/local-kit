import type { ToolInput, ToolOutput, ToolRunner, ToolRunnerContext } from "./types";

function throwIfAborted(context?: ToolRunnerContext): void {
  if (context?.signal?.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
}

const textRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const lines = text === "" ? [] : text.split(/\r?\n/);
  const words = text.trim() === "" ? 0 : text.trim().split(/\s+/u).length;
  const characters = [...text].length;
  const bytes = new TextEncoder().encode(text).byteLength;
  const sentences = text.trim() === "" ? 0 : (text.match(/[.!?]+(?=\s|$)/g) ?? []).length;
  return {
    text,
    metadata: { words, characters, bytes, lines: lines.length, sentences, readingMinutes: Math.max(1, Math.ceil(words / 220)) },
  };
};

const jsonRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  if (!text.trim()) return { text: "" };
  const value = JSON.parse(text) as unknown;
  return { text: JSON.stringify(value, null, 2), suggestedFilename: "formatted.json" };
};

const base64Runner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return { text: btoa(binary) };
};

const base64DecodeRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const binary = atob(text.replace(/\s+/gu, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return { text: new TextDecoder().decode(bytes) };
};

const uuidRunner: ToolRunner = async (_input, context) => {
  throwIfAborted(context);
  return { text: crypto.randomUUID() };
};

const passwordRunner: ToolRunner = async ({ options = {} }, context) => {
  throwIfAborted(context);
  const length = Math.max(8, Math.min(256, Number(options.length ?? 20)));
  const requestedAlphabet = String(options.alphabet ?? "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-");
  const alphabet = (requestedAlphabet || "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-").slice(0, 256);
  const limit = 256 - (256 % alphabet.length);
  let result = "";
  const bytes = new Uint8Array(32);
  while (result.length < length) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= limit) continue;
      result += alphabet[byte % alphabet.length];
      if (result.length === length) break;
    }
  }
  return { text: result, metadata: { length } };
};

const hashRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return { text: [...new Uint8Array(digest)].map((part) => part.toString(16).padStart(2, "0")).join(""), suggestedFilename: "sha256.txt" };
};

const timestampRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const date = text.trim() ? new Date(text) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date or timestamp.");
  return { text: JSON.stringify({ iso: date.toISOString(), unixSeconds: Math.floor(date.getTime() / 1000), local: date.toString() }, null, 2) };
};

const unitRunner: ToolRunner = async ({ value = 1, fromUnit = "km", toUnit = "mi" }, context) => {
  throwIfAborted(context);
  const factors: Record<string, number> = { m: 1, km: 1000, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254 };
  if (!(fromUnit in factors) || !(toUnit in factors)) throw new Error("Choose a supported distance unit.");
  return { text: String((value * factors[fromUnit]) / factors[toUnit]), metadata: { fromUnit, toUnit, value } };
};

const regexRunner: ToolRunner = async ({ text = "" }, context) => {
  throwIfAborted(context);
  const [pattern = "", sample = ""] = text.split(/\n---\n/u);
  if (!pattern) return { text: "Enter a pattern, then add a sample after a line containing ---" };
  const match = new RegExp(pattern, "g");
  const matches = [...sample.matchAll(match)].map((item) => ({ match: item[0], index: item.index, groups: item.slice(1) }));
  return { text: JSON.stringify({ count: matches.length, matches }, null, 2) };
};

function parseCsv(text: string): string[][] {
  return text.trim() === "" ? [] : text.trim().split(/\r?\n/u).map((line) => line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")));
}

const csvRunner: ToolRunner = async ({ text = "" }, context): Promise<ToolOutput> => {
  throwIfAborted(context);
  const rows = parseCsv(text);
  if (rows.length === 0) return { text: "Paste CSV data to inspect it locally." };
  const headers = rows[0];
  const body = rows.slice(1);
  const duplicateRows = body.length - new Set(body.map((row) => row.join("\u001f"))).size;
  const emptyCells = body.reduce((total, row) => total + headers.filter((_, index) => !(row[index] ?? "").trim()).length, 0);
  const summary = { rows: body.length, columns: headers.length, headers, duplicateRows, emptyCells };
  return { text: JSON.stringify(summary, null, 2), metadata: { rows: body.length, columns: headers.length, duplicateRows, emptyCells }, suggestedFilename: "csv-summary.json" };
};

const imageRunner: ToolRunner = async ({ file }, context): Promise<ToolOutput> => {
  throwIfAborted(context);
  if (!file) return { text: "Choose a local image to inspect it in this tab." };
  if (typeof createImageBitmap !== "function") return { text: `${file.name}\n${file.type || "unknown type"}\n${file.size} bytes`, metadata: { type: file.type || "unknown", bytes: file.size } };
  const bitmap = await createImageBitmap(file);
  const output = { name: file.name, type: file.type || "unknown", bytes: file.size, width: bitmap.width, height: bitmap.height, aspectRatio: Number((bitmap.width / bitmap.height).toFixed(4)) };
  bitmap.close();
  return { text: JSON.stringify(output, null, 2), metadata: { type: output.type, bytes: output.bytes, width: output.width, height: output.height }, suggestedFilename: "image-info.json" };
};

const mediaRunner: ToolRunner = async ({ file }, context): Promise<ToolOutput> => {
  throwIfAborted(context);
  if (!file) return { text: "Choose a local audio or video file to inspect it in this tab." };
  return { text: JSON.stringify({ name: file.name, type: file.type || "unknown", bytes: file.size, lastModified: new Date(file.lastModified).toISOString() }, null, 2), metadata: { type: file.type || "unknown", bytes: file.size }, suggestedFilename: "media-info.json" };
};

const pdfRunner: ToolRunner = async ({ file, text = "", options = {} }, context): Promise<ToolOutput> => {
  throwIfAborted(context);
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const title = String(options.toolTitle ?? "");
  if (title.toLowerCase().includes("text to pdf")) {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const lines = text.split(/\r?\n/u).slice(0, 42);
    lines.forEach((line, index) => page.drawText(line.slice(0, 110), { x: 48, y: page.getHeight() - 64 - index * 15, size: 11, font, color: rgb(0.1, 0.14, 0.16) }));
    const bytes = await pdf.save();
    return { text: `Created a ${bytes.byteLength}-byte PDF locally.`, files: [new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" })], metadata: { pages: 1, bytes: bytes.byteLength }, suggestedFilename: "local-toolbox.pdf" };
  }
  if (!file) return { text: "Choose a local PDF to inspect it in this tab." };
  const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  return { text: JSON.stringify({ name: file.name, bytes: file.size, pages: pdf.getPageCount(), title: pdf.getTitle() || "" }, null, 2), metadata: { pages: pdf.getPageCount(), bytes: file.size }, suggestedFilename: "pdf-info.json" };
};

const identityRunner: ToolRunner = async ({ file, text = "", options = {} }, context): Promise<ToolOutput> => {
  throwIfAborted(context);
  const title = String(options.toolTitle ?? text).toLowerCase();
  if (title === "browser info") {
    return {
      text: JSON.stringify({
        userAgent: navigator.userAgent,
        language: navigator.language,
        platform: navigator.platform,
        online: navigator.onLine,
        cookiesEnabled: navigator.cookieEnabled,
        viewport: `${window.innerWidth} × ${window.innerHeight}`,
      }, null, 2),
      suggestedFilename: "browser-info.json",
    };
  }
  if (title === "keyboard inspector") {
    return { text: "Keyboard Inspector is ready. Press keys while this page is focused to inspect them." };
  }
  if (!file && text) return { text, metadata: { characters: [...text].length, bytes: new TextEncoder().encode(text).byteLength } };
  if (!file) return { text: "Choose a local file or enter text to run this local tool." };
  const buffer = await file.slice(0, 32).arrayBuffer();
  const hex = [...new Uint8Array(buffer)].map((part) => part.toString(16).padStart(2, "0")).join(" ");
  return { text: `${file.name}\n\n${hex}`, metadata: { type: file.type || "unknown", bytes: file.size, lastModified: new Date(file.lastModified).toISOString() }, suggestedFilename: `${file.name}.txt` };
};

export const RUNNERS: Record<string, ToolRunner> = {
  text: textRunner,
  json: jsonRunner,
  base64: base64Runner,
  base64Decode: base64DecodeRunner,
  uuid: uuidRunner,
  password: passwordRunner,
  hash: hashRunner,
  timestamp: timestampRunner,
  unit: unitRunner,
  regex: regexRunner,
  csv: csvRunner,
  pdf: pdfRunner,
  image: imageRunner,
  media: mediaRunner,
  identity: identityRunner,
};

export async function runTool(runner: string, input: ToolInput, context?: ToolRunnerContext): Promise<ToolOutput> {
  const implementation = RUNNERS[runner] ?? identityRunner;
  return implementation(input, context);
}
