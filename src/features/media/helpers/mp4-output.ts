import type { ToolResult, ToolRunContext } from "../../../core/types";
import { str } from "../../utilities/helpers/core";
import type { Mp4EncodeOptions } from "./mp4-encoder";

type Options = Record<string, unknown>;
type Request = Omit<Mp4EncodeOptions, "signal" | "onProgress">;
type Angle = 0 | 90 | 180 | 270;

/** True when the caller asks for MP4 output. */
export function wantsMp4(o: Options): boolean {
  return str(o, "format", "webm") === "mp4" || str(o, "mimeType", "").startsWith("video/mp4");
}

/** Reads an optional number. Returns undefined when the option is absent or not numeric. */
export function optionalNumber(o: Options, key: string): number | undefined {
  const raw = o[key];
  if (raw === undefined || raw === null || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/** Maps the quality preset (low, medium, high) to a bitrate. An explicit bitrate option wins; medium returns `medium`. */
export function qualityBitrate(o: Options, medium?: number): number | undefined {
  const explicit = optionalNumber(o, "bitrate");
  if (explicit !== undefined) return explicit;
  const preset = str(o, "quality", "medium");
  if (preset === "low") return 1_500_000;
  if (preset === "high") return 12_000_000;
  return medium;
}

/**
 * Maps a clockwise angle plus canvas-style flips onto Mediabunny order (rotate, then flip).
 * The result matches the canvas transform rotate(angle) then scale(-1,1) and scale(1,-1).
 */
export function mp4Transform(angle: number, flipH: boolean, flipV: boolean): { rotate: Angle; flip: boolean } {
  const mod = (n: number) => ((n % 360) + 360) % 360;
  const a = mod(angle);
  let rotate: number;
  let flip: boolean;
  if (!flipH && !flipV) { rotate = a; flip = false; }
  else if (flipH && !flipV) { rotate = mod(-a); flip = true; }
  else if (!flipH && flipV) { rotate = mod(180 - a); flip = true; }
  else { rotate = mod(a + 180); flip = false; }
  return { rotate: rotate as Angle, flip };
}

const H264_UNSUPPORTED = "This browser cannot encode H.264 (avc1) video, so no MP4 file was made. Choose WebM instead.";

/** Throws before any encoding starts when WebCodecs cannot encode H.264 at this size. */
export async function assertH264(width: number, height: number): Promise<void> {
  if (typeof VideoEncoder === "undefined") throw new Error(H264_UNSUPPORTED);
  const even = (value: number) => Math.max(2, Math.floor(value / 2) * 2);
  let supported = false;
  try {
    const result = await VideoEncoder.isConfigSupported({ codec: "avc1.640028", width: even(width), height: even(height), bitrate: 2_000_000, framerate: 30 });
    supported = result.supported === true;
  } catch {
    supported = false;
  }
  if (!supported) throw new Error(H264_UNSUPPORTED);
}

/** Encodes the file to MP4 and builds the tool result. The encoder loads on first use. */
export async function mp4Result(
  file: File,
  name: string,
  request: Request,
  ctx: ToolRunContext,
  json: Record<string, unknown> | ((blob: Blob) => Record<string, unknown>),
  notice?: string,
): Promise<ToolResult> {
  await assertH264(request.width ?? 1920, request.height ?? 1080);
  const { encodeMp4 } = await import("./mp4-encoder");
  const blob = await encodeMp4(file, { ...request, signal: ctx.signal, onProgress: ctx.onProgress });
  const extra = typeof json === "function" ? json(blob) : json;
  return {
    files: [{ name, blob }],
    preview: { kind: "video", data: URL.createObjectURL(blob), mime: "video/mp4" },
    json: { ...extra, container: "mp4", codec: "H.264 (avc1)", encoder: "WebCodecs via Mediabunny", bytes: blob.size },
    notice,
  };
}
