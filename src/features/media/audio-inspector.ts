import alias_0 from "./audio-waveform";
import alias_1 from "./audio-spectrogram";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "audio-waveform": alias_0,
  "audio-spectrogram": alias_1,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["op"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file to inspect.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer);
    const peak = peakDb(channels);
    let rms = 0;
    let frames = 0;
    for (const channel of channels) for (let i = 0; i < channel.length; i += 1) { rms += channel[i] ** 2; frames += 1; }
    rms = frames ? Math.sqrt(rms / frames) : 0;
    const dominant = dominantFrequency(channels[0] ?? new Float32Array(1), buffer.sampleRate);
    const canvas = document.createElement("canvas");
    canvas.width = 1000; canvas.height = 240;
    const g = canvas.getContext("2d");
    if (g) {
      g.fillStyle = str(o, "background", "#0f172a"); g.fillRect(0, 0, 1000, 240);
      g.fillStyle = str(o, "color", "#38bdf8");
      const bucket = Math.max(1, Math.floor(buffer.length / 1000));
      for (let x = 0; x < 1000; x += 1) {
        let max = 0;
        for (let i = x * bucket; i < (x + 1) * bucket && i < buffer.length; i += 1) max = Math.max(max, Math.abs(channels[0][i] ?? 0));
        const h = Math.max(1, max * 118);
        g.fillRect(x, 120 - h, 1, h * 2);
      }
    }
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Waveform render failed."))), "image/png"));
    return {
      json: { name: file.name, type: file.type || "unknown", bytes: file.size, durationSeconds: round(buffer.duration, 4), sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels, frames: buffer.length, peakDb: round(peak, 2), rmsDb: round(20 * Math.log10(Math.max(1e-12, rms)), 2), dominantFrequencyHz: round(dominant, 2) },
      text: `${file.name}\nType: ${file.type || "unknown"}\nSize: ${file.size} bytes\nDuration: ${buffer.duration.toFixed(3)} s\nSample rate: ${buffer.sampleRate} Hz\nChannels: ${buffer.numberOfChannels}\nPeak: ${peak.toFixed(2)} dBFS\nDominant pitch: ${dominant.toFixed(1)} Hz`,
      preview: { kind: "image", data: URL.createObjectURL(png), mime: "image/png", width: 1000, height: 240, caption: "Waveform" },
      metadata: { duration: round(buffer.duration, 4), sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels, bytes: file.size },
    };
  } finally { await context.close().catch(() => undefined); }
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
