import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const o = input.options ?? {};
  const kind = str(o, "kind", "white");
  const duration = Math.max(0.05, Math.min(120, num(o, "duration", 10)));
  const sampleRate = num(o, "sampleRate", 44100);
  const frames = Math.floor(duration * sampleRate);
  const data = new Float32Array(frames);
  let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0; let previous = 0;
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1;
    if (kind === "pink") {
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    } else if (kind === "brown") {
      previous = (previous + 0.02 * white) / 1.02;
      data[i] = previous * 3.5;
    } else {
      data[i] = white * 0.5;
    }
    if (i % 20000 === 0) { ctx.onProgress?.((i / frames) * 0.8, "Generating noise"); await Promise.resolve(); }
  }
  const wav = encodeWav([data], sampleRate);
  return { files: [{ name: `${kind}-noise.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${kind} noise` }, json: { kind, duration, sampleRate, frames, algorithm: kind === "white" ? "uniform random" : kind === "pink" ? "Paul Kellet filter" : "integrated random walk" } };
});
export default impl;
