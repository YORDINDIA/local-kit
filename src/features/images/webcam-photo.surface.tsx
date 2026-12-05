// @main-thread
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, FlipHorizontal, RotateCcw, Upload, Video, VideoOff } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";
import { capturedFrameToBlob } from "./webcam-photo";

/** Camera surface. The DOM camera API stays in the surface; the implementation
 * receives a captured File and remains worker-safe. */
function WebcamPhotoSurface({ input, result, status, error, setInput, run, download, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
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
    <section className="feature-surface webcam-photo" aria-label={t("image.webcam.label")}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={t("image.webcam.uploadFallback")}
        onChange={(e) => {
          onFallbackUpload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="generic-surface">
        <div className="pane">
          <div className="pane__head">
            <div>
              <span className="micro">{t("kind.camera")}</span>
              <strong>{cameraActive ? t("image.webcam.liveViewfinder") : t("image.webcam.standby")}</strong>
            </div>
            <span className="chip">{cameraActive ? t("image.webcam.live") : t("image.webcam.off")}</span>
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
                <strong>{t("image.webcam.readyTitle")}</strong>
                <p className="muted">{t("image.webcam.permissionHint")}</p>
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
                <Video size={15} /> {t("image.webcam.startCamera")}
              </button>
            ) : (
              <>
                <button type="button" className="btn btn--primary" disabled={status === "running" || countdown > 0} onClick={() => void capture()}>
                  <Camera size={15} /> {t("image.webcam.takePhoto")}
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={stop}>
                  <VideoOff size={14} /> {t("image.webcam.stop")}
                </button>
              </>
            )}

            <button type="button" className={`chip${mirror ? " is-active" : ""}`} aria-pressed={mirror} onClick={() => setMirror((m) => !m)}>
              <FlipHorizontal size={13} /> {t("image.webcam.mirror")}
            </button>

            <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span className="micro">{t("image.webcam.timer")}</span>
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
              <Upload size={14} /> {t("image.webcam.uploadFile")}
            </button>
          </div>

          {(camError || error) && (
            <div className="output-error card" style={{ marginTop: 12 }}>
              <strong>{t("image.webcam.cameraNotice")}</strong>
              <p className="muted">{camError || error}</p>
            </div>
          )}
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("image.webcam.capturedPhoto")}</span>
              <strong>{previewUrl ? t("image.webcam.readyToSave") : t("image.webcam.noPhoto")}</strong>
            </div>
            {result?.metadata?.width && (
              <span className="micro tnum">{String(result.metadata.width)}×{String(result.metadata.height)}</span>
            )}
          </div>

          {previewUrl ? (
            <>
              <div className="output-actions">
                <button type="button" className="btn btn--primary btn--sm" onClick={() => download(0)}>
                  <Download size={14} /> {t("image.webcam.downloadPng")}
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setInput({ files: [] })}>
                  <RotateCcw size={14} /> {t("action.clear")}
                </button>
              </div>
              <div className="preview preview--image">
                <img src={previewUrl} alt={t("image.webcam.capturedAlt")} />
              </div>
            </>
          ) : (
            <div className="pane__placeholder">
              <span className="empty-glyph"><Camera size={20} /></span>
              <strong>{t("image.webcam.snapshotTitle")}</strong>
              <p className="muted">{t("image.webcam.emptyHint")}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(WebcamPhotoSurface as FeatureSurface).managesOptions = true;
export default WebcamPhotoSurface;
