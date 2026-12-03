import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round } from "../utilities/helpers/core";
import { encodeWav } from "./helpers/audio";
const ROWS = [697, 770, 852, 941];
const COLS = [1209, 1336, 1477, 1633];
const KEYS: Record<string, [number, number]> = {
  "1": [0, 0], "2": [0, 1], "3": [0, 2], "A": [0, 3],
  "4": [1, 0], "5": [1, 1], "6": [1, 2], "B": [1, 3],
  "7": [2, 0], "8": [2, 1], "9": [2, 2], "C": [2, 3],
  "*": [3, 0], "0": [3, 1], "#": [3, 2], "D": [3, 3],
};
const impl: ToolImplementation = asyncImpl(async (input) => {
  const o = input.options ?? {};
  const digits = str(o, "digits", "1234567890#").toUpperCase();
  const tone = Math.max(0.02, Math.min(2, num(o, "toneSeconds", 0.2)));
  const gap = Math.max(0, Math.min(2, num(o, "gapSeconds", 0.1)));
  const sampleRate = num(o, "sampleRate", 44100);
  const valid = [...digits].filter((digit) => digit in KEYS);
  if (!valid.length) throw new Error("Enter DTMF digits 0-9, A-D, * or #.");
  const frames = Math.floor((valid.length * (tone + gap)) * sampleRate);
  const data = new Float32Array(frames);
  valid.forEach((digit, index) => {
    const [row, column] = KEYS[digit];
    const from = Math.floor(index * (tone + gap) * sampleRate);
    const to = Math.min(frames, from + Math.floor(tone * sampleRate));
    for (let i = from; i < to; i += 1) {
      const t = (i - from) / sampleRate;
      const envelope = Math.min(1, (t / 0.01), ((tone - t) / 0.01));
      data[i] = (Math.sin(2 * Math.PI * ROWS[row] * t) + Math.sin(2 * Math.PI * COLS[column] * t)) * 0.25 * Math.max(0, envelope);
    }
  });
  const wav = encodeWav([data], sampleRate);
  return { files: [{ name: "dtmf-tones.wav", blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `DTMF: ${valid.join("")}` }, json: { digits: valid, toneSeconds: tone, gapSeconds: gap, sampleRate, frames } };
});
export default impl;
