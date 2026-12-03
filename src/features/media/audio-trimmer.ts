import alias_0 from "./audio-volume";
import alias_1 from "./audio-fade";
import alias_2 from "./audio-speed";
import alias_3 from "./audio-tempo";
import alias_4 from "./audio-pitch";
import alias_5 from "./reverse-audio";
import alias_6 from "./normalize-audio";
import alias_7 from "./remove-silence";
import alias_8 from "./stereo-to-mono";
import alias_9 from "./audio-converter";
import alias_10 from "./audio-joiner";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "audio-volume": alias_0,
  "audio-fade": alias_1,
  "audio-speed": alias_2,
  "audio-tempo": alias_3,
  "audio-pitch": alias_4,
  "reverse-audio": alias_5,
  "normalize-audio": alias_6,
  "remove-silence": alias_7,
  "stereo-to-mono": alias_8,
  "audio-converter": alias_9,
  "audio-joiner": alias_10,
};

function aliasFor(options: Record<string, unknown> | undefined) {
  for (const key of ["op"]) {
    const value = options?.[key];
    if (typeof value === "string" && ALIAS_IMPLS[value]) return ALIAS_IMPLS[value];
  }
  return undefined;
}

import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence } from "./helpers/audio";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const start = Math.max(0, Math.min(num(o, "start", 0), buffer.duration - 0.01));
    const end = Math.max(start + 0.01, Math.min(num(o, "end", buffer.duration), buffer.duration));
    const from = Math.floor(start * buffer.sampleRate);
    const to = Math.floor(end * buffer.sampleRate);
    const channels = channelsOf(buffer).map((channel) => channel.slice(from, to));
    const wav = encodeWav(channels, buffer.sampleRate, num(o, "bitDepth", 16) === 24 ? 24 : num(o, "bitDepth", 16) === 32 ? 32 : 16);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-trim.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav", caption: `${start.toFixed(2)}s → ${end.toFixed(2)}s` }, json: { start, end, duration: round(end - start, 4), sampleRate: buffer.sampleRate } };
  } finally { await context.close().catch(() => undefined); }
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
