// MP4 output with H.264 (avc1). Encodes through WebCodecs with Mediabunny 1.66.5 (MPL-2.0).
// Mediabunny is pure JavaScript. It calls the browser WebCodecs API and contains no WebAssembly.
// Loaded lazily from helpers/mp4-output.ts. Verified in Chromium only; the Firefox gate is pending.
import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_MEDIUM,
  canEncodeVideo,
  type CropRectangle,
  type Rotation,
  type VideoSample,
} from "mediabunny";

export interface Mp4EncodeOptions {
  /** Trim start, in seconds. Omit to start at the beginning. */
  startSeconds?: number;
  /** Trim end, in seconds. Omit to end at the input end. */
  endSeconds?: number;
  width?: number;
  height?: number;
  /** Clockwise rotation, applied before flip and crop. */
  rotate?: Rotation;
  /** Horizontal flip, applied after rotation. */
  flip?: boolean;
  /** Crop rectangle in source pixels, applied before resize. */
  crop?: CropRectangle;
  /** Target video bitrate in bits per second. Omit for the medium quality preset. */
  bitrate?: number;
  frameRate?: number;
  /** Playback speed. A value other than 1 retimes the video and removes the audio. */
  speed?: number;
  muteAudio?: boolean;
  signal?: AbortSignal;
  onProgress?: (value: number, label?: string) => void;
}

/** H.264 needs even dimensions. Round down and keep at least 2 pixels. */
export function evenDimension(value: number): number {
  return Math.max(2, Math.floor(value / 2) * 2);
}

/** True when this browser can encode H.264 at the requested size. */
export async function canEncodeMp4(width?: number, height?: number): Promise<boolean> {
  try {
    return await canEncodeVideo("avc", {
      width: width ? evenDimension(width) : undefined,
      height: height ? evenDimension(height) : undefined,
      quality: QUALITY_MEDIUM,
    });
  } catch {
    return false;
  }
}

/** Re-encodes a video file to an MP4 with H.264 video. Throws before encoding when H.264 is unavailable. */
export async function encodeMp4(source: Blob, o: Mp4EncodeOptions = {}): Promise<Blob> {
  if (o.signal?.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
  const speed = o.speed && o.speed > 0 ? o.speed : 1;
  if (!(await canEncodeMp4(o.width, o.height))) {
    throw new Error("This browser cannot encode H.264 video, so no MP4 file was made. Choose WebM instead.");
  }
  const input = new Input({ source: new BlobSource(source), formats: ALL_FORMATS });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const retime = speed === 1
    ? undefined
    : (sample: VideoSample): VideoSample => {
      sample.setTimestamp(sample.timestamp / speed);
      sample.setDuration(sample.duration / speed);
      return sample;
    };
  try {
    const trim = o.startSeconds !== undefined || o.endSeconds !== undefined
      ? { start: o.startSeconds, end: o.endSeconds }
      : undefined;
    const conversion = await Conversion.init({
      input,
      output,
      trim,
      video: {
        codec: "avc",
        ...(o.bitrate ? { bitrate: o.bitrate } : { quality: QUALITY_MEDIUM }),
        width: o.width ? evenDimension(o.width) : undefined,
        height: o.height ? evenDimension(o.height) : undefined,
        fit: "fill",
        rotate: o.rotate,
        flip: o.flip,
        crop: o.crop,
        frameRate: o.frameRate,
        keyFrameInterval: 2,
        forceTranscode: true,
        process: retime,
      },
      audio: o.muteAudio || speed !== 1 ? { discard: true } : undefined,
    });
    if (!conversion.isValid) {
      const reasons = conversion.discardedTracks.map((track) => String(track.reason)).join("; ");
      throw new Error(`This file cannot be converted to MP4 in this browser. ${reasons}`.trim());
    }
    const abort = () => { void conversion.cancel(); };
    o.signal?.addEventListener("abort", abort, { once: true });
    conversion.onProgress = (value) => o.onProgress?.(value, "Encoding H.264");
    try {
      await conversion.execute();
    } finally {
      o.signal?.removeEventListener("abort", abort);
    }
    if (o.signal?.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
    if (!target.buffer) throw new Error("The MP4 encoder produced no data.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}
