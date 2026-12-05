import type { ToolImplementation, ToolResult } from "../../core/types";
import { extractEmbeddedImages, loadPdf, readBytes, requireFiles, zipBlobs } from "./helpers/pdf";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const bytes = await readBytes(file, ctx);
  const doc = await loadPdf(bytes);
  const images = await extractEmbeddedImages(doc, ctx);
  if (!images.length) return { text: "No embedded raster images were found in this PDF.", metadata: { images: 0 } };
  if (images.length === 1) {
    return {
      files: [{ name: images[0].name, blob: images[0].blob }],
      metadata: { images: 1, zip: false },
      notice: "Embedded images are extracted from the PDF object stream. Vectors and masked images may be skipped.",
    };
  }
  const zipped = await zipBlobs(images.map((i) => ({ name: i.name, blob: i.blob })), ctx);
  return {
    files: [{ name: "pdf-images.zip", blob: zipped }],
    metadata: { images: images.length, zip: true },
    notice: "Embedded images are extracted from the PDF object stream. Vectors and masked images may be skipped.",
  };
};
export default impl;
