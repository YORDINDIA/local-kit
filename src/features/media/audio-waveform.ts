import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const width = Math.max(200, Math.min(4000, num(o, "width", 1600)));
    const height = Math.max(80, Math.min(1200, num(o, "height", 400)));
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("Canvas 2D is not available.");
    g.fillStyle = str(o, "background", "#0b1220"); g.fillRect(0, 0, width, height);
    const channels = channelsOf(buffer);
    const colors = [str(o, "color", "#22d3ee"), "#a78bfa", "#f472b6", "#fbbf24"];
    for (let c = 0; c < channels.length; c += 1) {
      g.fillStyle = colors[c % colors.length];
      const band = height / channels.length;
      const bucket = Math.max(1, Math.floor(buffer.length / width));
      for (let x = 0; x < width; x += 1) {
        let max = 0;
        for (let i = x * bucket; i < Math.min((x + 1) * bucket, buffer.length); i += 1) max = Math.max(max, Math.abs(channels[c][i] ?? 0));
        const h = Math.max(1, max * (band / 2) * 0.92);
        g.fillRect(x, band * c + band / 2 - h, 1, h * 2);
      }
    }
    ctx.onProgress?.(0.8, "Drawing waveform");
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Waveform export failed."))), "image/png"));
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-waveform.png`, blob }], preview: { kind: "image", data: URL.createObjectURL(blob), mime: "image/png", width, height, caption: "Waveform" }, metadata: { width, height, channels: channels.length, duration: round(buffer.duration, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
