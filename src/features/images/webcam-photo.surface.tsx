// @main-thread
import { useEffect, useRef, useState } from "react";
import type { FeatureSurfaceProps } from "../../core/ui-contract";
import { capturedFrameToBlob } from "./webcam-photo";

/** Camera surface. The DOM camera API stays in the surface; the implementation
 * receives a captured File and remains worker-safe. */
export default function WebcamPhotoSurface({ input, status, setInput, run }: FeatureSurfaceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); }, []);

  const start = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera capture is unavailable in this browser or context. Upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Camera permission was denied.");
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { setError("Start the camera before taking a photo."); return; }
    const delay = Math.max(0, Math.min(10, Number(input.options?.countdown ?? 3)));
    if (delay > 0) {
      setCountdown(delay);
      for (let remaining = delay; remaining > 0; remaining--) {
        setCountdown(remaining);
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
      setCountdown(0);
    }
    try {
      const blob = await capturedFrameToBlob(video);
      const file = new File([blob], `photo-${Date.now()}.png`, { type: "image/png" });
      setInput({ files: [file] });
      run();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The frame could not be captured.");
    }
  };

  return (
    <section className="feature-surface webcam-photo" aria-label="Webcam photo">
      <div className="feature-surface__stage">
        <video ref={videoRef} playsInline muted style={{ maxWidth: "100%", borderRadius: 12 }} />
        {countdown > 0 && <p className="micro" aria-live="polite">Capture in {countdown}</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="feature-surface__controls">
        <label>Countdown (seconds)
          <input type="number" min={0} max={10} value={Number(input.options?.countdown ?? 3)}
            onChange={(event) => setInput({ options: { ...(input.options ?? {}), countdown: Number(event.target.value) } })} />
        </label>
        <button type="button" className="btn" onClick={start}>Start camera</button>
        <button type="button" className="btn" disabled={status === "running"} onClick={capture}>Take photo</button>
      </div>
    </section>
  );
}
