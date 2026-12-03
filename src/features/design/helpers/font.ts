// Worker-safe font file inspection. Parses sfnt/WOFF headers, the table
// directory, the name table and maxp. No DOM access and no default export.

export interface FontReport {
  format: string;
  tables: Array<{ tag: string; offset: number; length: number }>;
  family: string;
  style: string;
  glyphs: number;
  unitsPerEm: number;
  bytes: number;
  warnings: string[];
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let text = "";
  for (let index = 0; index < length && start + index < bytes.length; index++) {
    text += String.fromCharCode(bytes[start + index]);
  }
  return text;
}

/** Read a small subset of OpenType metadata directly from font bytes. */
export function inspectFont(bytes: Uint8Array, name = "font"): FontReport {
  if (bytes.length < 12) throw new Error(`"${name}" is too small to be a font file.`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = readAscii(bytes, 0, 4);
  let format = "sfnt";
  let tableStart = 0;
  let numTables = 0;
  if (magic === "wOFF") {
    format = "WOFF 1.0";
    numTables = view.getUint16(12, false);
    tableStart = 44;
  } else if (magic === "wOF2") {
    format = "WOFF 2.0";
    numTables = view.getUint16(12, false);
    tableStart = 48;
  } else if (magic === "OTTO") {
    format = "OpenType/CFF";
    numTables = view.getUint16(4, false);
    tableStart = 12;
  } else if (magic === "true" || magic === "typ1" || view.getUint32(0, false) === 0x00010000) {
    format = "TrueType";
    numTables = view.getUint16(4, false);
    tableStart = 12;
  } else {
    throw new Error(`"${name}" is not a recognised font file (TrueType, OpenType, WOFF or WOFF2).`);
  }
  if (numTables === 0 || numTables > 512) throw new Error(`"${name}" has an invalid table directory.`);
  const tables: FontReport["tables"] = [];
  const byTag = new Map<string, { offset: number; length: number }>();
  for (let index = 0; index < numTables; index++) {
    const entry = tableStart + index * (format === "WOFF 1.0" || format === "WOFF 2.0" ? 20 : 16);
    if (entry + 16 > bytes.length) throw new Error(`"${name}" has a truncated table directory.`);
    const tag = readAscii(bytes, entry, 4);
    let offset: number, length: number;
    if (format === "WOFF 1.0" || format === "WOFF 2.0") {
      offset = view.getUint32(entry + 12, false);
      length = view.getUint32(entry + 8, false);
    } else {
      offset = view.getUint32(entry + 8, false);
      length = view.getUint32(entry + 12, false);
    }
    tables.push({ tag, offset, length });
    byTag.set(tag, { offset, length });
  }
  const warnings: string[] = [];
  if (format === "WOFF 2.0") warnings.push("WOFF2 tables are Brotli-compressed; names and glyph count are read from the directory only.");
  let family = "unknown", style = "regular";
  const nameTable = byTag.get("name");
  if (nameTable && nameTable.offset + 6 <= bytes.length && format !== "WOFF 2.0") {
    const count = view.getUint16(nameTable.offset + 2, false);
    const stringOffset = nameTable.offset + view.getUint16(nameTable.offset + 4, false);
    for (let index = 0; index < Math.min(count, 400); index++) {
      const record = nameTable.offset + 6 + index * 12;
      if (record + 12 > bytes.length) break;
      const platform = view.getUint16(record, false);
      const nameId = view.getUint16(record + 6, false);
      const length = view.getUint16(record + 8, false);
      const offset = view.getUint16(record + 10, false);
      if ((nameId === 1 || nameId === 2 || nameId === 4 || nameId === 6) && platform === 3) {
        const start = stringOffset + offset;
        let text = "";
        for (let i = 0; i < length; i += 2) {
          if (start + i + 1 >= bytes.length) break;
          text += String.fromCharCode(view.getUint16(start + i, false));
        }
        if (nameId === 1) family = text || family;
        if (nameId === 2 || nameId === 4 || nameId === 6) style = text || style;
      }
    }
  } else if (format !== "WOFF 2.0") {
    warnings.push("No name table found; family and style could not be read.");
  }
  let glyphs = 0;
  const maxp = byTag.get("maxp");
  if (maxp && maxp.offset + 4 <= bytes.length && format !== "WOFF 2.0") glyphs = view.getUint16(maxp.offset + 4, false);
  let unitsPerEm = 1000;
  const head = byTag.get("head");
  if (head && head.offset + 20 <= bytes.length && format !== "WOFF 2.0") unitsPerEm = view.getUint16(head.offset + 18, false);
  return { format, tables, family, style, glyphs, unitsPerEm, bytes: bytes.length, warnings };
}
