// @main-thread
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, FlipHorizontal, RotateCcw, Upload, Video, VideoOff } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { capturedFrameToBlob } from "./webcam-photo";

/** Camera surface. The DOM camera API stays in the surface; the implementation
 * receives a captured File and remains worker-safe. */
function WebcamPhotoSurface({ input, result, status, error, setInput, run, download }: FeatureSurfaceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [camError, setCamError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [delay, setDelay] = useState(() => Number(input.options?.countdown ?? 3));
  // run() reads the input from the last render. Start the run after the render that carries the new file.
  const [runPending, setRunPending] = useState(false);
  useEffect(() => {
    if (!runPending) return;
    setRunPending(false);
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runPending, input.files]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const previewUrl = useMemo(() => {
    const data = result?.preview?.data;
    const blob = data instanceof Blob ? data : result?.files?.[0]?.blob;
    return blob ? URL.createObjectURL(blob) : "";
  }, [result]);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const stop = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  };

  const start = async () => {
    setCamError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError("Camera capture is unavailable in this browser or context. Upload an image instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (cause) {
      setCamError(cause instanceof Error ? cause.message : "Camera permission was denied.");
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCamError("Start the camera before taking a photo.");
      return;
    }
    const seconds = Math.max(0, Math.min(10, Math.round(delay)));
    if (seconds > 0) {
      for (let remaining = seconds; remaining > 0; remaining -= 1) {
        setCountdown(remaining);
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
      setCountdown(0);
    }
    try {
      const blob = await capturedFrameToBlob(video);
      const file = new File([blob], `photo-${Date.now()}.png`, { type: "image/png" });
      setInput({ files: [file], options: { ...(input.options ?? {}), countdown: seconds } });
      setRunPending(true);
    } catch (cause) {
      setCamError(cause instanceof Error ? cause.message : "The frame could not be captured.");
    }
  };

  const onFallbackUpload = (file?: File) => {
    if (!file) return;
    setCamError("");
    setInput({ files: [file] });
    setRunPending(true);
  };

  return (
    <section className="feature-surface webcam-photo" aria-label="Webcam photo studio">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload photo fallback"
        onChange={(e) => {
          onFallbackUpload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="generic-surface">
        <div className="pane">
          <div className="pane__head">
            <div>
              <span className="micro">Camera</span>
              <strong>{cameraActive ? "Live viewfinder" : "Camera standby"}</strong>
            </div>
            <span className="chip">{cameraActive ? "Live" : "Off"}</span>
          </div>

          <div className="feature-surface__stage" style={{ position: "relative", minHeight: 300, flex: 1 }}>
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: "100%",
                maxHeight: 360,
                borderRadius: 10,
                transform: mirror ? "scaleX(-1)" : undefined,
                display: cameraActive ? "block" : "none",
              }}
            />
            {!cameraActive && (
              <div className="pane__placeholder">
                <span className="empty-glyph"><Camera size={20} /></span>
                <strong>Ready when you are</strong>
                <p className="muted">Camera permission is only requested when you click Start camera.</p>
              </div>
            )}
            {countdown > 0 && (
              <div
                aria-live="polite"
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(0,0,0,0.35)",
                  color: "#fff",
                  fontSize: 64,
                  fontWeight: 700,
                }}
              >
                {countdown}
              </div>
            )}
          </div>

          <div className="pane__actions">
            {!cameraActive ? (
              <button type="button" className="btn btn--primary" onClick={() => void start()}>
                <Video size={15} /> Start camera
              </button>
            ) : (
              <>
                <button type="button" className="btn btn--primary" disabled={status === "running" || countdown > 0} onClick={() => void capture()}>
                  <Camera size={15} /> Take photo
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={stop}>
                  <VideoOff size={14} /> Stop
                </button>
              </>
            )}

            <button type="button" className={`chip${mirror ? " is-active" : ""}`} aria-pressed={mirror} onClick={() => setMirror((m) => !m)}>
              <FlipHorizontal size={13} /> Mirror
            </button>

            <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span className="micro">Timer</span>
              <select
                className="field"
                style={{ width: 90, minHeight: 34, padding: "4px 26px 4px 10px" }}
                value={delay}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDelay(val);
                  setInput({ options: { ...(input.options ?? {}), countdown: val } });
                }}
              >
                <option value={0}>0s</option>
                <option value={3}>3s</option>
                <option value={5}>5s</option>
                <option value={10}>10s</option>
              </select>
            </label>

            <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Upload file
            </button>
          </div>

          {(camError || error) && (
            <div className="output-error card" style={{ marginTop: 12 }}>
              <strong>Camera notice</strong>
              <p className="muted">{camError || error}</p>
            </div>
          )}
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">Captured photo</span>
              <strong>{previewUrl ? "Ready to save" : "No photo taken yet"}</strong>
            </div>
            {result?.metadata?.width && (
              <span className="micro tnum">{String(result.metadata.width)}×{String(result.metadata.height)}</span>
            )}
          </div>

          {previewUrl ? (
            <>
              <div className="output-actions">
                <button type="button" className="btn btn--primary btn--sm" onClick={() => download(0)}>
                  <Download size={14} /> Download PNG
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setInput({ files: [] })}>
                  <RotateCcw size={14} /> Clear
                </button>
              </div>
              <div className="preview preview--image">
                <img src={previewUrl} alt="Captured webcam frame" />
              </div>
            </>
          ) : (
            <div className="pane__placeholder">
              <span className="empty-glyph"><Camera size={20} /></span>
              <strong>Snapshot appears here</strong>
              <p className="muted">Start the camera and click Take photo, or upload a photo to process locally.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(WebcamPhotoSurface as FeatureSurface).managesOptions = true;
export default WebcamPhotoSurface;
