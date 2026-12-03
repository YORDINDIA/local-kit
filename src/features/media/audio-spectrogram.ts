import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const size = 1024;
    const hop = Math.max(1, Math.floor(size / 2));
    const channel = channelsOf(buffer)[0] ?? new Float32Array(1);
    const columns = Math.max(1, Math.min(1600, Math.floor(channel.length / hop)));
    const canvas = document.createElement("canvas");
    canvas.width = columns; canvas.height = size / 2;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("Canvas 2D is not available.");
    const image = g.createImageData(columns, size / 2);
    const palette = (value: number) => {
      const t = Math.max(0, Math.min(1, value));
      return [Math.round(255 * Math.min(1, t * 3)), Math.round(255 * Math.max(0, Math.min(1, (t - 0.3) * 2.5))), Math.round(255 * Math.max(0, Math.min(1, (t - 0.65) * 3)))];
    };
    let dominantBin = 0;
    let dominantMagnitude = 0;
    for (let x = 0; x < columns; x += 1) {
      const real = new Float32Array(size); const imag = new Float32Array(size);
      for (let i = 0; i < size; i += 1) {
        const sample = channel[x * hop + i] ?? 0;
        real[i] = sample * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
      }
      fft(real, imag);
      for (let y = 0; y < size / 2; y += 1) {
        const magnitude = Math.hypot(real[y], imag[y]) / (size / 2);
        const db = 20 * Math.log10(Math.max(1e-9, magnitude));
        const value = Math.max(0, Math.min(1, (db + 90) / 90));
        const [r, gg, b] = palette(value);
        const offset = ((size / 2 - 1 - y) * columns + x) * 4;
        image.data[offset] = r; image.data[offset + 1] = gg; image.data[offset + 2] = b; image.data[offset + 3] = 255;
        if (magnitude > dominantMagnitude && y > 2) { dominantMagnitude = magnitude; dominantBin = y; }
      }
      if (x % 20 === 0) { ctx.onProgress?.((x / columns) * 0.8, "Computing FFT"); await Promise.resolve(); }
    }
    g.putImageData(image, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Spectrogram export failed."))), "image/png"));
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-spectrogram.png`, blob }], preview: { kind: "image", data: URL.createObjectURL(blob), mime: "image/png", width: columns, height: size / 2, caption: "Spectrogram (low → high frequency)" }, json: { columns, fftSize: size, dominantFrequencyHz: round((dominantBin * buffer.sampleRate) / size, 2), duration: round(buffer.duration, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
