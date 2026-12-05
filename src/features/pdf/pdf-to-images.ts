// Canonical impl for PDF-to-image tools, embedded image extraction and screenshots.

import type { ToolImplementation, ToolResult } from "../../core/types";
import {
  assertAlive, numberOpt, parseOptions, readBytes, requireFiles, report, safeName, stringOpt,
} from "./helpers/pdf";
import { renderPages, screenshotRegion } from "./helpers/pdfjs";
import { extractEmbeddedImages, loadPdf, zipBlobs } from "./helpers/pdf";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const fmt = stringOpt(o, "format", "png") as "png" | "jpeg" | "webp" | "jpg" | "images" | "pdf-screenshot";
  const bytes = await readBytes(file, ctx);

  if (fmt === "images") {
    const doc = await loadPdf(bytes);
    const images = await extractEmbeddedImages(doc, ctx);
    if (!images.length) return { text: "No embedded raster images were found in this PDF.", metadata: { images: 0 } };
    // One image: one file in its real format (.jpg, .jp2 or .png). Two or more: one ZIP.
    if (images.length === 1) {
      return { files: [{ name: images[0].name, blob: images[0].blob }], metadata: { images: 1, zip: false } };
    }
    return {
      files: [{ name: "pdf-images.zip", blob: await zipBlobs(images.map((i) => ({ name: i.name, blob: i.blob })), ctx) }],
      metadata: { images: images.length, zip: true },
    };
  }

  if (fmt === "pdf-screenshot") {
    const page = numberOpt(o, "page", 1);
    const region = {
      x: numberOpt(o, "x", 0),
      y: numberOpt(o, "y", 0),
      width: numberOpt(o, "width", 400),
      height: numberOpt(o, "height", 300),
    };
    const blob = await screenshotRegion(bytes, page, region, numberOpt(o, "scale", 2), ctx);
    return {
      files: [{ name: safeName(file.name, `page-${page}-crop`, "png"), blob }],
      preview: { kind: "image", mime: "image/png", data: blob },
      json: { page, region },
    metadata: { page, width: region.width, height: region.height },
    };
  }

  const format = fmt === "jpg" ? "jpeg" : fmt === "webp" ? "webp" : fmt === "jpeg" ? "jpeg" : "png";
  const pagesRaw = stringOpt(o, "pages", "");
  const selected = pagesRaw ? pagesRaw.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0) : undefined;
  const rendered = await renderPages(bytes, {
    format,
    dpi: numberOpt(o, "dpi", 150),
    quality: numberOpt(o, "quality", 0.9),
    pages: selected,
  }, ctx);
  assertAlive(ctx);
  const ext = format === "jpeg" ? "jpg" : format;
  const files = rendered.map((r) => ({ name: safeName(file.name, `page-${r.page}`, ext), blob: r.blob }));
  report(ctx, 100, "Done");
  return {
    files,
    preview: { kind: "image", mime: `image/${format === "jpeg" ? "jpeg" : format}`, data: files[0]?.blob },
    metadata: { pages: files.length, format, dpi: numberOpt(o, "dpi", 150) },
  };
};
export default impl;
