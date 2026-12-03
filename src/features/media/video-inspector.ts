import alias_0 from "./video-frames";
import alias_1 from "./video-trim";
import alias_2 from "./video-thumbnails";
import alias_3 from "./extract-audio";
import alias_4 from "./video-crop";
import alias_5 from "./video-compress";
import alias_6 from "./video-resize";
import alias_7 from "./mute-video";
import alias_8 from "./video-rotate";
import alias_9 from "./video-speed";
import alias_10 from "./video-converter";

const ALIAS_IMPLS: Record<string, import("../../core/types").ToolImplementation> = {
  "video-frames": alias_0,
  "video-trim": alias_1,
  "video-thumbnails": alias_2,
  "extract-audio": alias_3,
  "video-crop": alias_4,
  "video-compress": alias_5,
  "video-resize": alias_6,
  "mute-video": alias_7,
  "video-rotate": alias_8,
  "video-speed": alias_9,
  "video-converter": alias_10,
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
import { loadVideo, releaseVideo, seekVideo, canvasOf, drawFrame, canvasToBlob, detectCodecs, assertEncodable, reencodeVideo } from "./helpers/video";

const impl: ToolImplementation = asyncImpl(async (input, ctx) => {
  const file = input.files?.[0];
  if (!file) throw new Error("Choose a video file.");
  const o = input.options ?? {};
  const source = await loadVideo(file, ctx.signal);
  try {
    const at = Math.max(0, Math.min(num(o, "at", Math.min(1, source.duration / 2)), source.duration - 0.01));
    await seekVideo(source.video, at, ctx.signal);
    const canvas = canvasOf(Math.min(1280, source.width), Math.min(720, source.height));
    drawFrame(source.video, canvas);
    const png = await canvasToBlob(canvas, "image/png");
    const codecs = detectCodecs();
    return {
      json: { name: file.name, type: file.type || "unknown", bytes: file.size, durationSeconds: round(source.duration, 4), width: source.width, height: source.height, aspectRatio: round(source.width / Math.max(1, source.height), 6), fpsEstimate: "not available from HTMLVideoElement", previewAt: round(at, 3), codecSupport: codecs },
      text: `${file.name}\nDuration: ${source.duration.toFixed(3)} s\nResolution: ${source.width}×${source.height}\nSize: ${file.size} bytes\nPreview at: ${at.toFixed(2)} s\nWebM VP9: ${codecs.webmVP9 ? "yes" : "no"} · MP4 H.264: ${codecs.mp4H264 ? "yes" : "no"}`,
      preview: { kind: "video", data: URL.createObjectURL(png), mime: "image/png", width: canvas.width, height: canvas.height, caption: `Frame at ${at.toFixed(2)} s` },
      metadata: { duration: round(source.duration, 4), width: source.width, height: source.height, bytes: file.size },
    };
  } finally { releaseVideo(source); }
});
const dispatch: import("../../core/types").ToolImplementation = (input, ctx) => {
  const target = aliasFor({ ...(input.options ?? {}) });
  return target ? target(input, ctx) : impl(input, ctx);
};

export default dispatch;
