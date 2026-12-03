import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence, renderOffline } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const speed = Math.max(0.25, Math.min(4, num(input.options, "speed", 1.5)));
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const rendered = await renderOffline(buffer, (offline, node) => {
      node.playbackRate.value = speed;
      node.connect(offline.destination);
    }, Math.max(1, Math.floor(buffer.length / speed)), buffer.sampleRate);
    const wav = encodeWav(channelsOf(rendered), rendered.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-speed-${speed}x.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { speed, pitchFollows: true, duration: round(rendered.duration, 4) }, notice: "Playback rate changes both speed and pitch, like a tape." };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
