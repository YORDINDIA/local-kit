import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const files = input.files ?? [];
  if (files.length < 2) throw new Error("Choose at least two audio files.");
  const gap = Math.max(0, num(input.options, "gapSeconds", 0));
  const crossfade = Math.max(0, num(input.options, "crossfadeSeconds", 0));
  const decoded: AudioBuffer[] = [];
  for (let i = 0; i < files.length; i += 1) {
    ctx.onProgress?.((i / files.length) * 0.7, `Decoding ${i + 1}/${files.length}`);
    const { buffer, context } = await decodeAudio(files[i], ctx);
    decoded.push(buffer);
    await context.close().catch(() => undefined);
  }
  const rate = decoded[0].sampleRate;
  const channelCount = Math.max(...decoded.map((b) => b.numberOfChannels));
  const total = decoded.reduce((sum, b) => sum + b.length, 0) + gap * rate * (decoded.length - 1) - crossfade * rate * (decoded.length - 1);
  const output = Array.from({ length: channelCount }, () => new Float32Array(Math.max(1, Math.floor(total))));
  let cursor = 0;
  for (let i = 0; i < decoded.length; i += 1) {
    const buffer = decoded[i];
    const fade = i > 0 ? Math.min(crossfade, buffer.duration) : 0;
    const fadeFrames = Math.floor(fade * rate);
    for (let c = 0; c < channelCount; c += 1) {
      const source = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1));
      for (let j = 0; j < source.length; j += 1) {
        const index = cursor + j;
        if (index >= output[c].length) break;
        const weight = j < fadeFrames ? j / Math.max(1, fadeFrames) : 1;
        output[c][index] += source[j] * weight;
      }
    }
    cursor += buffer.length + (i < decoded.length - 1 ? gap * rate - fadeFrames : 0);
  }
  const ctor = new OfflineAudioContext(channelCount, output[0].length, rate);
  const audioBuffer = ctor.createBuffer(channelCount, output[0].length, rate);
  output.forEach((channel, index) => audioBuffer.copyToChannel(channel, index));
  const wav = encodeWav(output, rate, 16);
  return { files: [{ name: "joined-audio.wav", blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { files: files.map((f) => f.name), gapSeconds: gap, crossfadeSeconds: crossfade, sampleRate: rate, duration: round(output[0].length / rate, 4) } };
});
export default impl;
