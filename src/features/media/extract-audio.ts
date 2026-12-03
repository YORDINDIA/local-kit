import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence, renderOffline } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const start = Math.max(0, Math.min(num(o, "start", 0), buffer.duration - 0.01));
    const end = Math.max(start + 0.01, Math.min(num(o, "end", buffer.duration), buffer.duration));
    const from = Math.floor(start * buffer.sampleRate);
    const to = Math.floor(end * buffer.sampleRate);
    const trimmed = context.createBuffer(buffer.numberOfChannels, to - from, buffer.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c += 1) trimmed.copyToChannel(buffer.getChannelData(c).slice(from, to), c);
    const fade = Math.max(0, num(o, "fade", 0));
    const rendered = fade > 0
      ? await renderOffline(trimmed, (offline, node) => {
          const gain = offline.createGain();
          gain.gain.setValueAtTime(0, 0);
          gain.gain.linearRampToValueAtTime(1, Math.min(fade, trimmed.duration));
          gain.gain.setValueAtTime(1, Math.max(0, trimmed.duration - fade));
          gain.gain.linearRampToValueAtTime(0.0001, trimmed.duration);
          node.connect(gain).connect(offline.destination);
        })
      : trimmed;
    const wav = encodeWav(channelsOf(rendered), rendered.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-audio.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { start, end, fade, duration: round(rendered.duration, 4), sampleRate: rendered.sampleRate } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
