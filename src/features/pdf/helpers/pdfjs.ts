// pdfjs-dist helpers: rendering, text extraction and structure inspection.
// Worker URL is resolved at build time; no DOM access at module load.

import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { ToolRunContext } from "../../../core/types";
import { assertAlive, canvasToBlob, makeCanvas, PdfInvalidError, PdfProtectedError, PdfUnsupportedError, report } from "./pdf";
import { canEncode } from "../../images/helpers/canvas";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfPageInfo {
  page: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
}

export interface PdfDocInfo {
  pages: number;
  version: string;
  encrypted: boolean;
  linearized: boolean;
  pageInfo: PdfPageInfo[];
  fonts: string[];
  hasAttachments: boolean;
  tagged: boolean;
}

type LoadingTask = ReturnType<typeof pdfjs.getDocument>;

export async function openPdf(
  bytes: Uint8Array,
  password = "",
): Promise<Awaited<LoadingTask["promise"]>> {
  let task: LoadingTask;
  try {
    task = pdfjs.getDocument({
      data: bytes.slice(),
      password,
      disableFontFace: true,
      useSystemFonts: false,
    });
  } catch (err) {
    if (isPasswordError(err)) throw new PdfProtectedError();
    throw new PdfInvalidError();
  }
  try {
    return await task.promise;
  } catch (err) {
    if (isPasswordError(err)) throw new PdfProtectedError();
    throw new PdfInvalidError();
  }
}

function isPasswordError(err: unknown): boolean {
  const name = (err as { name?: string })?.name;
  return name === "PasswordException" || /password/i.test(String((err as Error)?.message ?? ""));
}

export function mapPasswordError(err: unknown): Error {
  return isPasswordError(err) ? new PdfProtectedError() : new PdfInvalidError();
}

/** Open with an empty password. Throws PdfProtectedError when a user password is required. */
export async function openWithEmptyPassword(bytes: Uint8Array): Promise<Awaited<LoadingTask["promise"]>> {
  try {
    return await openPdf(bytes, "");
  } catch (err) {
    if (err instanceof PdfProtectedError) {
      throw new PdfProtectedError("This PDF requires a password. Browser-side removal is not available.");
    }
    throw err;
  }
}

export async function destroy(doc: Awaited<LoadingTask["promise"]>): Promise<void> {
  try { await (doc as unknown as { destroy: () => Promise<void> }).destroy(); } catch { /* already destroyed */ }
}

export async function inspectPdf(bytes: Uint8Array, ctx: ToolRunContext): Promise<PdfDocInfo> {
  assertAlive(ctx);
  const doc = await openWithEmptyPassword(bytes);
  try {
    report(ctx, 30, "Reading pages");
    const labels = await doc.getPageLabels().catch(() => null);
    const markInfo = await doc.getMarkInfo().catch(() => null);
    const info = await doc.getMetadata().catch(() => null);
    const infoObj = (info?.info ?? {}) as Record<string, unknown>;
    const pageInfo: PdfPageInfo[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      assertAlive(ctx);
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      pageInfo.push({
        page: i,
        width: Math.round(vp.width),
        height: Math.round(vp.height),
        rotation: page.rotate,
        label: labels?.[i - 1] ?? String(i),
      });
      page.cleanup();
      report(ctx, 30 + (i / doc.numPages) * 50, `Page ${i}`);
    }
    report(ctx, 100, "Done");
    const header = String.fromCharCode(...bytes.subarray(0, 8));
    const versionMatch = /%PDF-(\d\.\d)/.exec(header);
    return {
      pages: doc.numPages,
      version: versionMatch?.[1] ?? "unknown",
      encrypted: false,
      linearized: Boolean(infoObj.IsLinearized),
      pageInfo,
      fonts: [],
      hasAttachments: false,
      tagged: Boolean(markInfo?.Marked),
    };
  } finally {
    await destroy(doc);
  }
}

export interface RenderOptions {
  scale?: number;
  dpi?: number;
  format?: "png" | "jpeg" | "webp";
  quality?: number;
  pages?: number[];
  password?: string;
}

export interface RenderedPage {
  page: number;
  blob: Blob;
  width: number;
  height: number;
}

/** Render selected pages (1-based) to image blobs. */
export async function renderPages(
  bytes: Uint8Array,
  opts: RenderOptions,
  ctx: ToolRunContext,
): Promise<RenderedPage[]> {
  const doc = opts.password ? await openPdf(bytes, opts.password) : await openWithEmptyPassword(bytes);
  const out: RenderedPage[] = [];
  try {
    const targets = opts.pages && opts.pages.length
      ? opts.pages.map((p) => Math.max(1, Math.min(doc.numPages, p)))
      : Array.from({ length: doc.numPages }, (_, i) => i + 1);
    const scale = opts.dpi ? opts.dpi / 72 : opts.scale ?? 1.5;
    const format = opts.format ?? "png";
    const mime = format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
    if (format === "webp" && !(await canEncode("webp"))) {
      throw new PdfUnsupportedError("This browser cannot save WebP images. Choose PNG or JPEG.");
    }
    for (let idx = 0; idx < targets.length; idx++) {
      assertAlive(ctx);
      const page = await doc.getPage(targets[idx]);
      const viewport = page.getViewport({ scale });
      const canvas = makeCanvas(Math.max(1, Math.floor(viewport.width)), Math.max(1, Math.floor(viewport.height)));
      if (!canvas) throw new PdfUnsupportedError("Canvas is not available in this environment.");
      const renderCtx = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (!renderCtx) throw new PdfUnsupportedError("2D canvas context is unavailable.");
      await page.render({ canvas: canvas as never, canvasContext: renderCtx as never, viewport }).promise;
      const blob = await canvasToBlob(canvas, mime, opts.quality ?? 0.9);
      out.push({ page: targets[idx], blob, width: canvas.width, height: canvas.height });
      page.cleanup();
      report(ctx, ((idx + 1) / targets.length) * 100, `Rendered page ${targets[idx]}`);
    }
    return out;
  } finally {
    await destroy(doc);
  }
}

export interface TextPage {
  page: number;
  text: string;
}

export async function extractText(
  bytes: Uint8Array,
  ctx: ToolRunContext,
  pages?: number[],
): Promise<TextPage[]> {
  const doc = await openWithEmptyPassword(bytes);
  const out: TextPage[] = [];
  try {
    const targets = pages && pages.length ? pages : Array.from({ length: doc.numPages }, (_, i) => i + 1);
    for (let idx = 0; idx < targets.length; idx++) {
      assertAlive(ctx);
      const page = await doc.getPage(targets[idx]);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ("str" in item ? String(item.str) : ""))
        .filter(Boolean);
      out.push({ page: targets[idx], text: strings.join(" ") });
      page.cleanup();
      report(ctx, ((idx + 1) / targets.length) * 100, `Page ${targets[idx]}`);
    }
    return out;
  } finally {
    await destroy(doc);
  }
}

/** Count words/characters per page from the embedded text layer. */
export async function countWords(bytes: Uint8Array, ctx: ToolRunContext): Promise<TextPage[]> {
  return extractText(bytes, ctx);
}

export async function pageCount(bytes: Uint8Array, ctx: ToolRunContext): Promise<number> {
  const doc = await openWithEmptyPassword(bytes);
  try {
    report(ctx, 100, "Done");
    return doc.numPages;
  } finally {
    await destroy(doc);
  }
}

export async function screenshotRegion(
  bytes: Uint8Array,
  pageNumber: number,
  region: { x: number; y: number; width: number; height: number },
  scale: number,
  ctx: ToolRunContext,
): Promise<Blob> {
  const doc = await openWithEmptyPassword(bytes);
  try {
    const page = await doc.getPage(Math.max(1, Math.min(doc.numPages, pageNumber)));
    const base = page.getViewport({ scale });
    const width = Math.max(1, Math.floor(region.width * scale));
    const height = Math.max(1, Math.floor(region.height * scale));
    const canvas = makeCanvas(width, height);
    if (!canvas) throw new PdfUnsupportedError("Canvas is not available in this environment.");
    const c = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!c) throw new PdfUnsupportedError("2D canvas context is unavailable.");
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, width, height);
    c.save();
    c.translate(-region.x * scale, -(base.height - (region.y + region.height) * scale));
    await page.render({ canvas: canvas as never, canvasContext: c as never, viewport: base }).promise;
    c.restore();
    report(ctx, 100, "Done");
    return await canvasToBlob(canvas, "image/png");
  } finally {
    await destroy(doc);
  }
}
