import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  const bpm = Math.max(30, Math.min(260, num(o, "bpm", 120)));
  const beats = Math.max(1, Math.min(256, Math.round(num(o, "beats", 16))));
  const accentEvery = Math.max(1, Math.min(16, Math.round(num(o, "accentEvery", 4))));
  const sampleRate = num(o, "sampleRate", 44100);
  const beatSeconds = 60 / bpm;
  const frames = Math.floor(beats * beatSeconds * sampleRate);
  const data = new Float32Array(frames);
  for (let beat = 0; beat < beats; beat += 1) {
    const accent = (beat + 1) % accentEvery === 0;
    const frequency = accent ? 1600 : 1000;
    const from = Math.floor(beat * beatSeconds * sampleRate);
    const length = Math.floor(Math.min(0.05, beatSeconds / 4) * sampleRate);
    for (let i = 0; i < length && from + i < frames; i += 1) {
      const t = i / sampleRate;
      data[from + i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 70) * (accent ? 0.6 : 0.35);
    }
  }
  const wav = encodeWav([data], sampleRate);
  return { files: [{ name: `metronome-${bpm}bpm.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${bpm} BPM · ${beats} beats` }, json: { bpm, beats, accentEvery, beatSeconds: round(beatSeconds, 6), duration: round(beats * beatSeconds, 4), sampleRate } };
});
export default impl;
