import alias_0 from "./noise-generator";
import alias_1 from "./metronome";
import alias_2 from "./frequency-sweep";
import alias_3 from "./binaural-beats";
import alias_4 from "./dtmf-generator";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "noise-generator": alias_0,
  "metronome": alias_1,
  "frequency-sweep": alias_2,
  "binaural-beats": alias_3,
  "dtmf-generator": alias_4,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["mode"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  const frequency = Math.max(20, Math.min(20000, num(o, "frequency", 440)));
  const duration = Math.max(0.05, Math.min(60, num(o, "duration", 2)));
  const waveform = str(o, "waveform", "sine");
  const amplitude = Math.max(0, Math.min(1, num(o, "amplitude", 0.5)));
  const sampleRate = num(o, "sampleRate", 44100);
  const frames = Math.floor(duration * sampleRate);
  const data = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) {
    const phase = (i / sampleRate) * frequency;
    let value = 0;
    if (waveform === "square") value = Math.sin(2 * Math.PI * phase) >= 0 ? 1 : -1;
    else if (waveform === "saw") value = 2 * (phase - Math.floor(phase + 0.5));
    else if (waveform === "triangle") value = 2 * Math.abs(2 * (phase - Math.floor(phase + 0.5))) - 1;
    else value = Math.sin(2 * Math.PI * phase);
    const envelope = Math.min(1, i / (sampleRate * 0.01), (frames - i) / (sampleRate * 0.01));
    data[i] = value * amplitude * Math.max(0, envelope);
  }
  const wav = encodeWav([data], sampleRate);
  return { files: [{ name: `tone-${frequency}hz-${waveform}.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${frequency} Hz ${waveform}` }, json: { frequency, duration, waveform, amplitude, sampleRate, frames } };
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
