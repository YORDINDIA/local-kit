// Shared PDF document builder for business documents. No DOM access at module load.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";
import type { Options } from "../../utilities/helpers/core";
import { num, str, list } from "../../utilities/helpers/core";

export interface LineItem {
  description: string;
  quantity: number;
  rate: number;
  taxPercent: number;
}

export interface BusinessDocOptions {
  title: string;
  reference: string;
  issueDate: string;
  dueDate?: string;
  from: string[];
  to: string[];
  items: LineItem[];
  notes?: string;
  currency: string;
  taxRate: number;
  discountPercent: number;
  showPrices: boolean;
  footer?: string;
}

function money(value: number, currency: string): string {
  return `${currency} ${value.toFixed(2)}`;
}

export function parseLineItems(o: Options): LineItem[] {
  const raw = o.items;
  if (Array.isArray(raw)) {
    return raw.map((item) => {
      if (typeof item === "string") return parseItemLine(item);
      const record = item as Record<string, unknown>;
      return {
        description: String(record.description ?? record.name ?? "Item"),
        quantity: Number(record.quantity ?? record.qty ?? 1) || 1,
        rate: Number(record.rate ?? record.price ?? 0) || 0,
        taxPercent: Number(record.taxPercent ?? record.tax ?? 0) || 0,
      };
    });
  }
  const text = str(o, "items", "");
  if (text.trim()) return text.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean).map(parseItemLine);
  return [{ description: "Professional services", quantity: 1, rate: num(o, "amount", 0), taxPercent: 0 }];
}

function parseItemLine(line: string): LineItem {
  const parts = line.split(/\|/u).map((part) => part.trim());
  return {
    description: parts[0] || "Item",
    quantity: Number(parts[1]) || 1,
    rate: Number(parts[2]) || 0,
    taxPercent: Number(parts[3]) || 0,
  };
}

export function docOptions(o: Options, title: string, showPrices: boolean): BusinessDocOptions {
  return {
    title,
    reference: str(o, "number", str(o, "reference", "DOC-001")),
    issueDate: str(o, "date", new Date().toISOString().slice(0, 10)),
    dueDate: str(o, "dueDate", "") || undefined,
    from: list(o, "from").length ? list(o, "from") : str(o, "from", "Your company\n123 Business Street\nCity, State").split(/\r?\n/u),
    to: list(o, "to").length ? list(o, "to") : str(o, "to", "Customer\nAddress").split(/\r?\n/u),
    items: parseLineItems(o),
    notes: str(o, "notes", ""),
    currency: str(o, "currency", "USD"),
    taxRate: num(o, "taxRate", 0),
    discountPercent: num(o, "discount", 0),
    showPrices,
    footer: str(o, "footer", "Generated locally. No data was sent to a server."),
  };
}

export function totals(o: BusinessDocOptions): { subtotal: number; discount: number; tax: number; total: number } {
  const subtotal = o.items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const discount = (subtotal * o.discountPercent) / 100;
  const itemTax = o.items.reduce((sum, item) => sum + (item.quantity * item.rate * item.taxPercent) / 100, 0);
  const tax = ((subtotal - discount) * o.taxRate) / 100 + itemTax;
  return { subtotal, discount, tax, total: subtotal - discount + tax };
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/u);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) current = candidate;
    else { lines.push(current); current = word; }
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildBusinessPdf(o: BusinessDocOptions): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page: PDFPage = doc.addPage([595.28, 841.89]); // A4
  let y = 0;
  const margin = 48;
  const width = 595.28;
  const height = 841.89;
  const ink = rgb(0.12, 0.16, 0.2);
  const muted = rgb(0.42, 0.47, 0.5);
  const line = rgb(0.85, 0.87, 0.89);
  const accent = rgb(0.12, 0.35, 0.42);

  const newPage = () => {
    page = doc.addPage([width, height]);
    y = height - margin;
  };
  const text = (value: string, x: number, size = 10, options: { font?: PDFFont; color?: ReturnType<typeof rgb>; gap?: number } = {}) => {
    if (y < margin + 40) newPage();
    page.drawText(value, { x, y, size, font: options.font ?? font, color: options.color ?? ink });
    y -= size + (options.gap ?? 5);
  };

  newPage();
  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: accent });
  text(o.title.toUpperCase(), margin, 22, { font: bold, color: accent, gap: 10 });
  text(`Reference: ${o.reference}`, margin, 10, { color: muted });
  text(`Issued: ${o.issueDate}${o.dueDate ? `   Due: ${o.dueDate}` : ""}`, margin, 10, { color: muted, gap: 18 });

  const leftX = margin;
  const rightX = 320;
  const blockTop = y;
  page.drawText("FROM", { x: leftX, y: blockTop, size: 8, font: bold, color: accent });
  page.drawText(o.showPrices ? "BILL TO" : "SHIP TO", { x: rightX, y: blockTop, size: 8, font: bold, color: accent });
  y = blockTop - 18;
  const fromLines = o.from.flatMap((entry) => wrap(entry, font, 10, 240));
  const toLines = o.to.flatMap((entry) => wrap(entry, font, 10, 220));
  fromLines.forEach((entry) => { text(entry, leftX, 10, { gap: 3 }); });
  const toStart = y;
  y = toStart;
  toLines.forEach((entry) => { text(entry, rightX, 10, { gap: 3 }); });
  y = Math.min(y, toStart - 18) - 12;

  if (y < margin + 120) newPage();
  const columns = o.showPrices
    ? [{ label: "Description", x: margin, w: 250 }, { label: "Qty", x: 320, w: 40 }, { label: "Rate", x: 380, w: 70 }, { label: "Tax %", x: 460, w: 45 }, { label: "Amount", x: 500, w: 48 }]
    : [{ label: "Description", x: margin, w: 330 }, { label: "Qty", x: 400, w: 60 }, { label: "Note", x: 470, w: 80 }];
  page.drawRectangle({ x: margin, y: y - 6, width: width - margin * 2, height: 22, color: rgb(0.94, 0.95, 0.96) });
  for (const column of columns) page.drawText(column.label, { x: column.x, y: y + 1, size: 9, font: bold, color: ink });
  y -= 28;

  for (const item of o.items) {
    if (y < margin + 90) { newPage(); y = height - margin - 20; }
    const description = wrap(item.description, font, 10, columns[0].w - 6);
    page.drawText(description[0] ?? "Item", { x: margin, y, size: 10, color: ink });
    page.drawText(String(item.quantity), { x: columns[1].x, y, size: 10, color: ink });
    if (o.showPrices) {
      page.drawText(money(item.rate, o.currency), { x: 380, y, size: 10, color: ink });
      page.drawText(`${item.taxPercent}%`, { x: 460, y, size: 10, color: ink });
      page.drawText(money(item.quantity * item.rate, o.currency), { x: 500, y, size: 9, color: ink });
    }
    y -= 16;
    description.slice(1).forEach((extra) => { page.drawText(extra, { x: margin, y, size: 8, color: muted }); y -= 12; });
  }
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.7, color: line });
  y -= 16;

  if (o.showPrices) {
    const t = totals(o);
    const right = 500;
    const row = (label: string, value: number, strong = false) => {
      if (y < margin + 40) newPage();
      page.drawText(label, { x: 350, y, size: strong ? 12 : 10, font: strong ? bold : font, color: strong ? accent : muted });
      page.drawText(money(value, o.currency), { x: right, y, size: strong ? 12 : 10, font: strong ? bold : font, color: ink });
      y -= strong ? 22 : 16;
    };
    row("Subtotal", t.subtotal);
    if (o.discountPercent) row(`Discount (${o.discountPercent}%)`, -t.discount);
    row("Tax", t.tax);
    row("Total", t.total, true);
  }

  if (o.notes) {
    y -= 10;
    text("NOTES", margin, 9, { font: bold, color: accent, gap: 12 });
    wrap(o.notes, font, 10, width - margin * 2).forEach((entry) => text(entry, margin, 10, { gap: 3 }));
  }
  if (y < margin + 60) newPage();
  page.drawLine({ start: { x: margin, y: margin + 30 }, end: { x: width - margin, y: margin + 30 }, thickness: 0.7, color: line });
  page.drawText(o.footer ?? "", { x: margin, y: margin + 14, size: 8, color: muted });
  if (o.showPrices) {
    const t = totals(o);
    if (y > margin + 60) page.drawText(`Total: ${money(t.total, o.currency)}`, { x: width - margin - 120, y: margin + 14, size: 8, color: muted });
  }
  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
