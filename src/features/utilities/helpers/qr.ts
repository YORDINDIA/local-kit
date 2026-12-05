// QR and barcode rendering helpers. DOM is only touched inside functions.

export interface QrOptions {
  text: string;
  size?: number;
  format?: "png" | "svg" | "dataurl";
  errorCorrection?: "L" | "M" | "Q" | "H";
  margin?: number;
  dark?: string;
  light?: string;
}

export async function renderQr(o: QrOptions): Promise<{ blob: Blob; text?: string; mime: string }> {
  const text = o.text;
  if (!text) throw new Error("Enter text or a URL to encode.");
  const QRCode = (await import("qrcode")).default;
  const format = o.format ?? "png";
  const margin = Math.max(0, Math.min(20, o.margin ?? 2));
  if (format === "svg") {
    const svg = await QRCode.toString(text, {
      type: "svg",
      errorCorrectionLevel: o.errorCorrection ?? "M",
      margin,
      color: { dark: o.dark ?? "#000000", light: o.light ?? "#ffffff" },
    });
    return { blob: new Blob([svg], { type: "image/svg+xml" }), text: svg, mime: "image/svg+xml" };
  }
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, text, {
    width: Math.max(64, Math.min(2048, o.size ?? 512)),
    errorCorrectionLevel: o.errorCorrection ?? "M",
    margin,
    color: { dark: o.dark ?? "#000000", light: o.light ?? "#ffffff" },
  });
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("QR canvas could not be encoded."))), "image/png");
  });
  return { blob, mime: "image/png" };
}

export interface BarcodeOptions {
  bcid: string;
  text: string;
  scale?: number;
  height?: number;
  includeText?: boolean;
  backgroundColor?: string;
  inkColor?: string;
}

export async function renderBarcode(o: BarcodeOptions): Promise<Blob> {
  if (!o.text) throw new Error("Enter the barcode value.");
  const bwipjs = (await import("bwip-js/browser")).default;
  const canvas = document.createElement("canvas");
  bwipjs.toCanvas(canvas, {
    bcid: o.bcid,
    text: o.text,
    scale: Math.max(1, Math.min(20, o.scale ?? 3)),
    height: Math.max(5, Math.min(100, o.height ?? 12)),
    includetext: o.includeText ?? true,
    textxalign: "center",
    backgroundcolor: o.backgroundColor ?? "FFFFFF",
    barcolor: o.inkColor ?? "000000",
  });
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("Barcode canvas could not be encoded."))), "image/png");
  });
}

export function wifiPayload(ssid: string, password: string, encryption = "WPA", hidden = false): string {
  const escape = (value: string) => value.replace(/([\\;,":])/gu, "\\$1");
  return `WIFI:T:${escape(encryption)};S:${escape(ssid)};P:${escape(password)};H:${hidden ? "true" : "false"};;`;
}

export function vcardPayload(fields: Record<string, string>): string {
  const names = (fields.name ?? "").trim().split(/\s+/u);
  const first = names.shift() ?? "";
  const last = names.join(" ");
  const lines = [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${last};${first};;;`,
    `FN:${fields.name ?? ""}`,
    fields.organization ? `ORG:${fields.organization}` : "",
    fields.title ? `TITLE:${fields.title}` : "",
    fields.phone ? `TEL;TYPE=CELL:${fields.phone}` : "",
    fields.email ? `EMAIL:${fields.email}` : "",
    fields.url ? `URL:${fields.url}` : "",
    fields.address ? `ADR:;;${fields.address};;;;` : "",
    "END:VCARD",
  ];
  return lines.filter(Boolean).join("\r\n");
}

export function ean13CheckDigit(partial: string): string {
  if (!/^\d{12}$/u.test(partial)) throw new Error("EAN-13 needs 12 digits before the check digit.");
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(partial[i]) * (i % 2 === 0 ? 1 : 3);
  return String((10 - (sum % 10)) % 10);
}

export function upcACheckDigit(partial: string): string {
  if (!/^\d{11}$/u.test(partial)) throw new Error("UPC-A needs 11 digits before the check digit.");
  let sum = 0;
  for (let i = 0; i < 11; i += 1) sum += Number(partial[i]) * (i % 2 === 0 ? 3 : 1);
  return String((10 - (sum % 10)) % 10);
}
