import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence, renderOffline } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const gainValue = Math.max(0, Math.min(16, num(o, "gain", 1.5)));
  const fadeIn = Math.max(0, num(o, "fadeIn", 0));
  const fadeOut = Math.max(0, num(o, "fadeOut", 0));
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const rendered = await renderOffline(buffer, (offline, node) => {
      const gain = offline.createGain();
      const now = 0;
      gain.gain.setValueAtTime(fadeIn > 0 ? 0.0001 : gainValue, now);
      if (fadeIn > 0) gain.gain.linearRampToValueAtTime(gainValue, Math.min(buffer.duration, fadeIn));
      if (fadeOut > 0) gain.gain.setValueAtTime(gainValue, Math.max(0, buffer.duration - fadeOut));
      if (fadeOut > 0) gain.gain.linearRampToValueAtTime(0.0001, buffer.duration);
      node.connect(gain).connect(offline.destination);
    });
    const wav = encodeWav(channelsOf(rendered), rendered.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-volume.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { gain: gainValue, fadeIn, fadeOut, duration: round(rendered.duration, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
