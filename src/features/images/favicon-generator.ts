import type { ToolImplementation, ToolResult, ToolRunContext } from "../../core/types";
import { buildZip } from "./helpers/batch";
import { canvasToBlob, checkCancelled, get2d, makeCanvas, parseNumber, report, type CanvasLike } from "./helpers/canvas";
import { iconCanvas, icoFromCanvas, textIconCanvas, APP_ICON_ANDROID_SIZES, APP_ICON_IOS_SIZES, FAVICON_SIZES } from "./helpers/ico";
import { rasterizeSvg } from "./helpers/svg";
import { decodeImage } from "./helpers/canvas";

async function sourceCanvas(input: { text?: string; files?: File[] }, ctx: ToolRunContext): Promise<CanvasLike> {
  checkCancelled(ctx.signal);
  const options = {};
  if (input.files?.length) {
    const file = input.files[0];
    if (file.type.includes("svg") || /\.svg$/i.test(file.name)) {
      return rasterizeSvg(await file.text(), 512, 512, ctx.signal);
    }
    const bitmap = await decodeImage(file, file.name, ctx.signal);
    const canvas = makeCanvas(bitmap.width, bitmap.height);
    get2d(canvas).drawImage(bitmap, 0, 0);
    if (typeof bitmap.close === "function") bitmap.close();
    return canvas;
  }
  const text = String(input.text ?? "").trim();
  if (!text) throw new Error("Upload a logo or enter a letter, initials or emoji to build a favicon.");
  return textIconCanvas(text, 512, options);
}

// Favicon Generator, Letter/Emoji Favicon, Image to ICO and App Icon Generator.
const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const options = input.options ?? {};
  const source = String(options.source ?? (input.text && !input.files?.length ? "text" : "file"));
  const logo = await sourceCanvas(input, ctx);
  const background = String(options.background ?? "#151922");
  const foreground = String(options.foreground ?? "#ffffff");
  const radius = parseNumber(options.radius, 0.22, 0, 1);
  const make = (size: number) => iconCanvas(logo, size, { background, foreground, radius });
  const outputs: Array<{ name: string; blob: Blob }> = [];
  if (source === "app") {
    for (const size of [...APP_ICON_IOS_SIZES, ...APP_ICON_ANDROID_SIZES]) {
      const rounded = Math.round(size);
      outputs.push({ name: `icon-${rounded}x${rounded}.png`, blob: await canvasToBlob(make(rounded), "png", 1, ctx.signal) });
      ctx.onProgress?.(20 + (outputs.length / 13) * 70, `Icon ${outputs.length}/13`);
    }
  } else if (source === "file") {
    const ico = await icoFromCanvas(logo, [16, 32, 48, 64, 128, 256]);
    outputs.push({ name: "favicon.ico", blob: ico });
  } else {
    const icoCanvas = make(48);
    outputs.push({ name: "favicon.ico", blob: await icoFromCanvas(icoCanvas, FAVICON_SIZES) });
    for (const size of [16, 32, 48]) {
      outputs.push({ name: `favicon-${size}.png`, blob: await canvasToBlob(make(size), "png", 1, ctx.signal) });
    }
    outputs.push({ name: "apple-touch-icon.png", blob: await canvasToBlob(make(180), "png", 1, ctx.signal) });
    outputs.push({ name: "android-chrome-192.png", blob: await canvasToBlob(make(192), "png", 1, ctx.signal) });
    outputs.push({ name: "android-chrome-512.png", blob: await canvasToBlob(make(512), "png", 1, ctx.signal) });
  }
  const zip = await buildZip(outputs, ctx.signal, ctx);
  return {
    files: [...outputs, { name: "icons.zip", blob: zip }],
    preview: { kind: "image", data: outputs[0].blob, mime: outputs[0].blob.type, caption: outputs[0].name },
    metadata: { source, icons: outputs.length, sizes: outputs.map((item) => item.name).join(", ") },
  };
};
export default impl;
