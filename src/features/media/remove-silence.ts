import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const thresholdDb = Math.max(-100, Math.min(-5, num(o, "thresholdDb", -45)));
  const minSilenceMs = Math.max(50, num(o, "minSilenceMs", 500));
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer);
    const segments = detectSilence(channels[0] ?? new Float32Array(1), thresholdDb, minSilenceMs, buffer.sampleRate);
    const keep = (index: number) => !segments.some(([start, end]) => index >= start && index < end);
    const trimmed = channels.map((channel) => {
      const out: number[] = [];
      for (let i = 0; i < channel.length; i += 1) if (keep(i)) out.push(channel[i]);
      return Float32Array.from(out);
    });
    const wav = encodeWav(trimmed, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-denoised.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { thresholdDb, minSilenceMs, removedSegments: segments.length, removedSeconds: round(segments.reduce((sum, [a, b]) => sum + (b - a), 0) / buffer.sampleRate, 3), remainingSeconds: round(trimmed[0]?.length / buffer.sampleRate, 3) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
