import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer).map((channel) => Float32Array.from(channel).reverse());
    const wav = encodeWav(channels, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-reversed.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { reversed: true, duration: round(buffer.duration, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
