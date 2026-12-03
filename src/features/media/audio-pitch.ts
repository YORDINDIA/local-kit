import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const semitones = Math.max(-24, Math.min(24, num(input.options, "semitones", 2)));
  const factor = 2 ** (semitones / 12);
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer).map((channel) => {
      const resampled = resample(channel, 1 / factor);
      return timeStretch(resampled, factor);
    });
    const length = buffer.length;
    const normalized = channels.map((c) => { const out = new Float32Array(length); out.set(c.subarray(0, length)); return out; });
    const wav = encodeWav(normalized, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-pitch-${semitones > 0 ? "+" : ""}${semitones}st.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { semitones, factor: round(factor, 6), duration: round(length / buffer.sampleRate, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
