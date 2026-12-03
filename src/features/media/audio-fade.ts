import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { decodeAudio, channelsOf, encodeWav, peakDb, resample, timeStretch, fft, dominantFrequency, detectSilence, renderOffline } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose an audio file.");
  const o = input.options ?? {};
  const { buffer, context } = await decodeAudio(file, ctx);
  try {
    const inSeconds = Math.max(0, Math.min(num(o, "fadeIn", 2), buffer.duration));
    const outSeconds = Math.max(0, Math.min(num(o, "fadeOut", 2), buffer.duration - inSeconds));
    const curve = String(o.curve ?? "linear");
    const rendered = await renderOffline(buffer, (offline, node) => {
      const gain = offline.createGain();
      gain.gain.setValueAtTime(inSeconds > 0 ? 0 : 1, 0);
      if (inSeconds > 0) {
        if (curve === "exponential") gain.gain.exponentialRampToValueAtTime(1, inSeconds);
        else gain.gain.linearRampToValueAtTime(1, inSeconds);
      }
      if (outSeconds > 0) {
        gain.gain.setValueAtTime(1, buffer.duration - outSeconds);
        if (curve === "exponential") gain.gain.exponentialRampToValueAtTime(0.0001, buffer.duration);
        else gain.gain.linearRampToValueAtTime(0, buffer.duration);
      }
      node.connect(gain).connect(offline.destination);
    });
    const wav = encodeWav(channelsOf(rendered), rendered.sampleRate);
    return { files: [{ name: `${file.name.replace(/\.[^.]+$/u, "")}-fade.wav`, blob: wav }], preview: { kind: "audio", data: URL.createObjectURL(wav), mime: "audio/wav" }, json: { fadeIn: inSeconds, fadeOut: outSeconds, curve, duration: round(rendered.duration, 4) } };
  } finally { await context.close().catch(() => undefined); }
});
export default impl;
