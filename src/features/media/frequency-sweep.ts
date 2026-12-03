import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  const start = Math.max(20, num(o, "start", 100));
  const end = Math.max(start + 1, num(o, "end", 10000));
  const duration = Math.max(0.1, Math.min(60, num(o, "duration", 5)));
  const sampleRate = num(o, "sampleRate", 44100);
  const frames = Math.floor(duration * sampleRate);
  const logarithmic = Boolean(o.logarithmic ?? true);
  const amplitude = Math.max(0, Math.min(1, num(o, "amplitude", 0.4)));
  const data = new Float32Array(frames);
  let phase = 0;
  for (let i = 0; i < frames; i += 1) {
    const t = i / frames;
    const frequency = logarithmic ? start * (end / start) ** t : start + (end - start) * t;
    phase += (2 * Math.PI * frequency) / sampleRate;
    data[i] = Math.sin(phase) * amplitude;
  }
  const wav = encodeWav([data], sampleRate);
  return { files: [{ name: `sweep-${start}-${end}hz.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${start} → ${end} Hz` }, json: { start, end, duration, logarithmic, sampleRate, frames } };
});
export default impl;
