import { PDFDocument } from "@cantoo/pdf-lib";
import type { ToolImplementation } from "../../core/types";
import { assertAlive, canvasToBlob, makeCanvas, parseOptions, readBytes, requireFiles, report, stringOpt } from "./helpers/pdf";

const impl: ToolImplementation = async (input, ctx) => {
  const files = requireFiles(input);
  const o = parseOptions(input);
  const doc = await PDFDocument.create();
  const fit = stringOpt(o, "fit", "page") === "image";
  for (let i = 0; i < files.length; i++) {
    assertAlive(ctx);
    const bytes = await readBytes(files[i], ctx);
    const type = files[i].type || "";
    let image;
    try {
      if (type === "image/png") image = await doc.embedPng(bytes);
      else if (type === "image/jpeg" || type === "image/jpg") image = await doc.embedJpg(bytes);
      else {
        // WebP/AVIF/BMP/GIF: rasterize through canvas first.
        const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: type || "image/png" }));
        const canvas = makeCanvas(bitmap.width, bitmap.height);
        if (!canvas) throw new Error("Canvas is not available.");
        const c = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
        if (!c) throw new Error("2D canvas context is unavailable.");
        c.drawImage(bitmap as CanvasImageSource, 0, 0);
        const png = await canvasToBlob(canvas, "image/png");
        image = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
        bitmap.close?.();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      throw new Error(`This image could not be opened: ${files[i].name}`);
    }
    const page = fit ? doc.addPage([image.width, image.height]) : doc.addPage();
    if (fit) page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    else {
      const { width, height } = page.getSize();
      const scale = Math.min(width / image.width, height / image.height);
      const w = image.width * scale, h = image.height * scale;
      page.drawImage(image, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h });
    }
    report(ctx, ((i + 1) / files.length) * 100, `Page ${i + 1}`);
  }
  const saved = await doc.save({ useObjectStreams: true });
  return {
    files: [{ name: "images.pdf", blob: new Blob([saved as BlobPart], { type: "application/pdf" }) }],
    preview: { kind: "pdf", mime: "application/pdf" },
    metadata: { images: files.length, pages: files.length },
  };
};
export default impl;
