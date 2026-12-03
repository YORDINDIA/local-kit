import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const targetDb = Math.max(-60, Math.min(0, num(input.options, "targetDb", -1)));
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer);
    const before = peakDb(channels);
    let peak = 0;
    for (const channel of channels) for (let i = 0; i < channel.length; i += 1) peak = Math.max(peak, Math.abs(channel[i]));
    const target = 10 ** (targetDb / 20);
    const gain = peak > 0 ? target / peak : 1;
    const scaled = channels.map((channel) => channel.map((value) => Math.max(-1, Math.min(1, value * gain))));
    const wav = encodeWav(scaled, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-normalized.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { beforePeakDb: round(before, 2), targetDb, afterPeakDb: round(peakDb(scaled), 2), gain: round(gain, 6) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
