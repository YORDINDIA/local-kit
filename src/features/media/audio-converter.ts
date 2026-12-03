import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const bitDepth = num(o, "bitDepth", 16) === 24 ? 24 : num(o, "bitDepth", 16) === 32 ? 32 : 16;
  const targetRate = num(o, "sampleRate", 0);
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer);
    const converted = targetRate > 0 && targetRate !== buffer.sampleRate
      ? channels.map((channel) => resample(channel, buffer.sampleRate / targetRate))
      : channels;
    const rate = targetRate > 0 ? targetRate : buffer.sampleRate;
    const wav = encodeWav(converted, rate, bitDepth);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { source: file.name, sampleRate: rate, bitDepth, channels: converted.length, duration: round(converted[0].length / rate, 4) }, notice: "Browser decoders support WAV, MP3, M4A, Ogg and many video soundtracks. FLAC depends on browser support." };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
