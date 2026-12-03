import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  const left = Math.max(20, Math.min(2000, num(o, "leftFrequency", 200)));
  const beat = Math.max(0.5, Math.min(40, num(o, "beatFrequency", 10)));
  const duration = Math.max(0.1, Math.min(120, num(o, "duration", 30)));
  const sampleRate = num(o, "sampleRate", 44100);
  const amplitude = Math.max(0, Math.min(1, num(o, "amplitude", 0.4)));
  const frames = Math.floor(duration * sampleRate);
  const l = new Float32Array(frames); const r = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) {
    const t = i / sampleRate;
    l[i] = Math.sin(2 * Math.PI * left * t) * amplitude;
    r[i] = Math.sin(2 * Math.PI * (left + beat) * t) * amplitude;
  }
  const wav = encodeWav([l, r], sampleRate);
  return { files: [{ name: `binaural-${beat}hz.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${beat} Hz binaural beat — use headphones` }, json: { leftFrequency: left, rightFrequency: left + beat, beatFrequency: beat, duration, sampleRate, channels: 2 }, notice: "Binaural beats need stereo headphones; each ear receives a different tone." };
});
export default impl;
