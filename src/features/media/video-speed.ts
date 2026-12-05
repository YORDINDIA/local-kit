import type { ToolImplementation } from "../../core/types";
import { asyncImpl, num, str, bool, round, progress } from "../utilities/helpers/core";
import { qualityBitrate, wantsMp4, mp4Result, optionalNumber, mp4Transform } from "./helpers/mp4-output";
import { loadVideo, releaseVideo, reencodeVideo } from "./helpers/video";
import { decodeAudio, channelsOf, timeStretch } from "./helpers/audio";
const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const speed = Math.max(0.25, Math.min(4, num(o, "speed", 1.5)));
  const source = await loadVideo(file, ctx.signal);
  const width = Math.round(num(o, "width", source.width));
  const height = Math.round(num(o, "height", source.height));
  releaseVideo(source);
  if (wantsMp4(o)) return mp4Result(file, `speed-${speed}x.mp4`, { startSeconds: optionalNumber(o, "start"), endSeconds: optionalNumber(o, "end"), width, height, frameRate: num(o, "fps", 30), speed, bitrate: qualityBitrate(o) }, ctx, { speed, width, height }, speed === 1 ? undefined : "MP4 output has no soundtrack when the speed changes.");
  let audioTrack: MediaStreamTrack | undefined;
  let audioContext: AudioContext | undefined;
  let audioSource: AudioBufferSourceNode | undefined;
  try {
    const decoded = await decodeAudio(file, ctx);
    audioContext = new AudioContext();
    const stretched = channelsOf(decoded.buffer).map((channel) => timeStretch(channel, 1 / speed));
    const buffer = audioContext.createBuffer(stretched.length, Math.max(...stretched.map((c) => c.length)), decoded.buffer.sampleRate);
    stretched.forEach((channel, index) => buffer.copyToChannel(new Float32Array(channel), index));
    audioSource = audioContext.createBufferSource();
    audioSource.buffer = buffer;
    const destination = audioContext.createMediaStreamDestination();
    audioSource.connect(destination);
    audioTrack = destination.stream.getAudioTracks()[0];
    audioSource.start();
  } catch {
    await audioContext?.close().catch(() => undefined);
    audioContext = undefined;
    audioTrack = undefined;
  }
  try {
    const result = await reencodeVideo(file, { start: num(o, "start", 0), end: num(o, "end", 1e9), width, height, fps: num(o, "fps", 30), speed, audioTrack, bitrate: qualityBitrate(o), signal: ctx.signal, onProgress: ctx.onProgress });
    const ext = result.mimeType.includes("mp4") ? "mp4" : "webm";
    return { files: [{ name: `speed-${speed}x.${ext}`, blob: result.blob }], preview: { kind: "video", data: URL.createObjectURL(result.blob), mime: result.mimeType }, json: { speed, audioPitchPreserved: Boolean(audioTrack), mimeType: result.mimeType }, notice: audioTrack ? undefined : "The soundtrack could not be decoded; the output is silent." };
  } finally {
    audioSource?.stop();
    await audioContext?.close().catch(() => undefined);
  }
});
export default impl;
