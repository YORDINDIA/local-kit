import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const mode = String(input.options?.mode ?? "mono");
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const channels = channelsOf(buffer);
    const length = buffer.length;
    let output: Float32Array[];
    if (mode === "mono") {
      const mixed = new Float32Array(length);
      for (let i = 0; i < length; i += 1) {
        let sum = 0;
        for (const channel of channels) sum += channel[i] ?? 0;
        mixed[i] = sum / Math.max(1, channels.length);
      }
      output = [mixed];
    } else if (mode === "stereo") {
      const left = channels[0] ?? new Float32Array(length);
      output = [left, Float32Array.from(left)];
    } else if (mode === "swap") {
      output = channels.length > 1 ? [channels[1], channels[0]] : [channels[0] ?? new Float32Array(length)];
    } else if (mode === "left" || mode === "right") {
      output = [(channels[mode === "left" ? 0 : 1] ?? new Float32Array(length))];
    } else throw new Error("Use mono, stereo, swap, left or right.");
    const wav = encodeWav(output, buffer.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-${mode}.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { mode, inputChannels: buffer.numberOfChannels, outputChannels: output.length } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
