// Web Audio helpers. No DOM access at module load.
import type { ToolRunContext } from "../../../core/types";

export interface DecodedAudio {
  buffer: AudioBuffer;
  context: AudioContext;
}

export async function decodeAudio(file: File, ctx?: ToolRunContext): Promise<DecodedAudio> {
  const binary = await file.arrayBuffer();
  if (ctx?.signal.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
  const AudioContextCtor: typeof AudioContext =
    typeof AudioContext !== "undefined"
      ? AudioContext
      : ((globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)!;
  if (!AudioContextCtor) throw new Error("Web Audio is not available in this browser.");
  const audio = new AudioContextCtor();
  try {
    const buffer = await audio.decodeAudioData(binary.slice(0));
    return { buffer, context: audio };
  } catch (error) {
    await audio.close().catch(() => undefined);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`This browser could not decode ${file.name || "the audio file"}. Try WAV, MP3, M4A or Ogg. ${detail}`);
  }
}

export function channelsOf(buffer: AudioBuffer): Float32Array[] {
  return Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
}

export function createBuffer(channels: Float32Array[], sampleRate: number): AudioBuffer {
  const ctor: typeof OfflineAudioContext =
    typeof OfflineAudioContext !== "undefined"
      ? OfflineAudioContext
      : ((globalThis as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext)!;
  if (!ctor) throw new Error("OfflineAudioContext is not available in this browser.");
  const offline = new ctor(channels.length, channels[0]?.length ?? 1, sampleRate);
  channels.forEach((channel, index) => offline.createBuffer(channels.length, channel.length, sampleRate).copyToChannel(new Float32Array(channel), 0));
  return offline.createBuffer(channels.length, channels[0]?.length ?? 1, sampleRate);
}

/** Render an audio buffer through an offline graph. */
export async function renderOffline(
  source: AudioBuffer,
  build: (offline: OfflineAudioContext, node: AudioBufferSourceNode) => void,
  length?: number,
  rate?: number,
): Promise<AudioBuffer> {
  const sampleRate = rate ?? source.sampleRate;
  const frames = length ?? source.length;
  const offline = new OfflineAudioContext(source.numberOfChannels, Math.max(1, frames), sampleRate);
  const node = offline.createBufferSource();
  node.buffer = source;
  build(offline, node);
  node.start();
  return offline.startRendering();
}

export function encodeWav(channels: Float32Array[], sampleRate: number, bitDepth: 16 | 24 | 32 = 16): Blob {
  const bytesPerSample = bitDepth / 8;
  const blockAlign = channels.length * bytesPerSample;
  const frames = channels[0]?.length ?? 0;
  const dataBytes = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const ascii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, bitDepth === 32 ? 3 : 1, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let frame = 0; frame < frames; frame += 1) {
    for (const channel of channels) {
      const value = Math.max(-1, Math.min(1, channel[frame] ?? 0));
      if (bitDepth === 16) {
        view.setInt16(offset, value < 0 ? value * 0x8000 : value * 0x7fff, true);
        offset += 2;
      } else if (bitDepth === 24) {
        const int = Math.round(value < 0 ? value * 0x800000 : value * 0x7fffff);
        view.setUint8(offset, int & 0xff);
        view.setUint8(offset + 1, (int >> 8) & 0xff);
        view.setUint8(offset + 2, (int >> 16) & 0xff);
        offset += 3;
      } else {
        view.setFloat32(offset, value, true);
        offset += 4;
      }
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function peakDb(channels: Float32Array[]): number {
  let peak = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i += 1) peak = Math.max(peak, Math.abs(channel[i]));
  return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
}

export function resample(channel: Float32Array, factor: number): Float32Array {
  if (Math.abs(factor - 1) < 1e-9) return channel;
  const length = Math.max(1, Math.floor(channel.length / factor));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const position = i * factor;
    const low = Math.floor(position);
    const high = Math.min(channel.length - 1, low + 1);
    const fraction = position - low;
    out[i] = (channel[low] ?? 0) * (1 - fraction) + (channel[high] ?? 0) * fraction;
  }
  return out;
}

/** Overlap-add time stretch. Changes duration without changing pitch. */
export function timeStretch(channel: Float32Array, factor: number): Float32Array {
  if (Math.abs(factor - 1) < 1e-9) return channel;
  const window = 2048;
  const hop = Math.max(1, Math.floor(window / 2));
  const outHop = Math.max(1, Math.round(hop * factor));
  const out = new Float32Array(Math.ceil(channel.length * factor) + window);
  let written = 0;
  for (let pos = 0; pos < channel.length; pos += hop) {
    const target = Math.floor(pos * factor);
    for (let i = 0; i < window; i += 1) {
      const sourceIndex = pos + i;
      const weight = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (window - 1));
      const index = target + i;
      if (index < out.length) out[index] += (channel[sourceIndex] ?? 0) * weight;
    }
    written = Math.max(written, target + outHop);
  }
  return out.subarray(0, Math.min(out.length, Math.max(1, written)));
}

export function fft(real: Float32Array, imag: Float32Array): void {
  const n = real.length;
  if (n < 2 || (n & (n - 1)) !== 0) throw new Error("FFT size must be a power of two.");
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = real[i]; real[i] = real[j]; real[j] = tr;
      const ti = imag[i]; imag[i] = imag[j]; imag[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    const wr = Math.cos(angle);
    const wi = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k += 1) {
        const ur = real[i + k];
        const ui = imag[i + k];
        const vr = real[i + k + len / 2] * cr - imag[i + k + len / 2] * ci;
        const vi = real[i + k + len / 2] * ci + imag[i + k + len / 2] * cr;
        real[i + k] = ur + vr;
        imag[i + k] = ui + vi;
        real[i + k + len / 2] = ur - vr;
        imag[i + k + len / 2] = ui - vi;
        const nextCr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nextCr;
      }
    }
  }
}

export function dominantFrequency(channel: Float32Array, sampleRate: number): number {
  const size = 4096;
  const start = Math.max(0, Math.floor(channel.length / 2 - size / 2));
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const sample = channel[start + i] ?? 0;
    real[i] = sample * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
  }
  fft(real, imag);
  let best = 0;
  let bestBin = 1;
  for (let i = 1; i < size / 2; i += 1) {
    const magnitude = real[i] * real[i] + imag[i] * imag[i];
    if (magnitude > best) { best = magnitude; bestBin = i; }
  }
  return (bestBin * sampleRate) / size;
}

export function detectSilence(channel: Float32Array, thresholdDb: number, minSilenceMs: number, sampleRate: number): Array<[number, number]> {
  const threshold = 10 ** (thresholdDb / 20);
  const minSamples = Math.max(1, Math.floor((minSilenceMs / 1000) * sampleRate));
  const segments: Array<[number, number]> = [];
  let start = -1;
  for (let i = 0; i < channel.length; i += 1) {
    if (Math.abs(channel[i]) >= threshold) {
      if (start >= 0 && i - start >= minSamples) segments.push([start, i]);
      start = -1;
    } else if (start < 0) {
      start = i;
    }
  }
  if (start >= 0 && channel.length - start >= minSamples) segments.push([start, channel.length]);
  return segments;
}
