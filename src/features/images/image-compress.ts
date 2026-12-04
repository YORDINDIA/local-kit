import type { ToolImplementation, ToolResult } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { getCapabilities, parseFormat, parseNumber, report } from "./helpers/canvas";
import { baseName, encodeCanvas, getFiles, loadImages } from "./helpers/tool-kit";

// Image Compressor, Image Optimizer and Batch Compressor share this module.
// Every file is decoded and honestly re-encoded at the requested quality.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const batch = options.batch === true;
  const files = getFiles(input, 1, batch ? 500 : 1);
  const images = await loadImages(files, ctx.signal, ctx);
  let format = parseFormat(options.format ?? options.to, "jpeg");
  const rawQuality = Number(options.quality);
  const normalizedQuality = Number.isFinite(rawQuality) && rawQuality > 1 ? rawQuality / 100 : options.quality;
  const quality = parseNumber(normalizedQuality, options.optimize ? 0.82 : 0.86, 0.01, 1);
  let notice: string | undefined;
  const caps = await getCapabilities();
  if (caps.encode[format] === false) {
    if (options.allowFallback !== false) {
      format = "jpeg";
      notice = `${String(options.format ?? format).toUpperCase()} export is not supported in this browser; JPEG was used instead.`;
    } else {
      throw new Error(`This browser cannot encode ${format.toUpperCase()}. Choose PNG or JPEG.`);
    }
  }
  const encoded: Array<{ name: string; blob: Blob }> = [];
  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    const item = await encodeCanvas(image.canvas, `${baseName(image.name)}-compressed`, format, quality, ctx.signal);
    encoded.push(item);
    report(ctx, 20 + ((index + 1) / images.length) * 75, `Compressed ${index + 1}/${images.length}`);
  }
  if (batch || encoded.length > 1) {
    return { files: [{ name: "compressed-images.zip", blob: await buildZip(encoded, ctx.signal, ctx) }], notice };
  }
  const file = encoded[0];
  const ratio = Math.round((file.blob.size / Math.max(1, files[0].size)) * 100);
  return {
    files: [file],
    preview: { kind: "image", data: file.blob, mime: file.blob.type, caption: file.name },
    metadata: {
      originalBytes: files[0].size, compressedBytes: file.blob.size,
      percentOfOriginal: ratio, quality, format,
    },
    notice: notice ?? (ratio >= 100 ? "Re-encoding did not reduce this image. Try a lower quality or a different format." : undefined),
  };
};
export default impl;
