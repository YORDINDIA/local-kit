import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const speed = Math.max(0.25, Math.min(4, num(input.options, "speed", 1.25)));
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer).map((channel) => timeStretch(channel, 1 / speed));
    const length = Math.max(...channels.map((c) => c.length));
    const normalized = channels.map((c) => { const out = new Float32Array(length); out.set(c); return out; });
    const wav = encodeWav(normalized, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-tempo-${speed}x.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { speed, pitchPreserved: true, duration: round(length / buffer.sampleRate, 4) }, notice: "Overlap-add time stretch keeps pitch nearly constant. Very short transients may soften." };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
