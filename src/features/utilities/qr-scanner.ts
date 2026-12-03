// @main-thread
// Camera access is requested inside run(), never at module load.
import jsQR from "jsqr";
import type { ToolImplementation } from "../../core/types";
import { asyncImpl, str } from "./helpers/core";

async function decodeFromImage(file: File, signal: AbortSignal): Promise<string[]> {
  const bitmap = await createImageBitmap(file);
  try {
    if (signal.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("Canvas 2D is not available.");
    g.drawImage(bitmap, 0, 0);
    const image = g.getImageData(0, 0, canvas.width, canvas.height);
    const result = jsQR(new Uint8ClampedArray(image.data), canvas.width, canvas.height);
    return result ? [result.data] : [];
  } finally {
    bitmap.close();
  }
}

async function decodeFromCamera(signal: AbortSignal, onProgress?: (v: number, label?: string) => void): Promise<string[]> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is not available in this context. Upload an image instead.");
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
  try {
    const video = document.createElement("video");
    video.srcObject = stream;
    video.playsInline = true;
    await video.play();
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(1280, video.videoWidth || 640);
    canvas.height = Math.min(1280, video.videoHeight || 480);
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g) throw new Error("Canvas 2D is not available.");
    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (signal.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
      g.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = g.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(new Uint8ClampedArray(image.data), canvas.width, canvas.height);
      if (result) return [result.data];
      onProgress?.((attempt + 1) / 40, "Scanning camera frames");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return [];
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  const found = file ? await decodeFromImage(file, ctx.signal) : await decodeFromCamera(ctx.signal, ctx.onProgress);
  if (!found.length) return { text: "No QR code was found.", json: { codes: [] }, notice: "Try a sharper image or point the camera directly at the code." };
  return { text: found.join("\n"), json: { codes: found }, metadata: { count: found.length, source: file ? "image" : "camera" } };
});
export default impl;
