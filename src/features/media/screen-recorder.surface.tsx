// @main-thread
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, Mic, Monitor, Square, Video } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { detectCodecs } from "./helpers/video";
import { channelsOf, decodeAudio, encodeWav } from "./helpers/audio";
import { t as coreT } from "../../core/i18n";

type RecorderMode = "screen-recorder" | "webcam-recorder" | "voice-recorder";

// MediaRecorder writes WebM or M4A, never WAV. Decode the clip and encode 16-bit PCM WAV.
async function toWav(source: Blob): Promise<Blob> {
  const decoded = await decodeAudio(new File([source], "recording"));
  try {
    return encodeWav(channelsOf(decoded.buffer), decoded.buffer.sampleRate);
  } finally {
    void decoded.context.close();
  }
}

function resolveMode(specId: string, presetMode?: unknown): RecorderMode {
  const m = String(presetMode ?? specId);
  if (m === "webcam-recorder") return "webcam-recorder";
  if (m === "voice-recorder") return "voice-recorder";
  return "screen-recorder";
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i += 1;
  }
  return `${size >= 100 || i === 0 ? Math.round(size) : size.toFixed(1)} ${units[i]}`;
}

function ScreenRecorderSurface({ spec, input, result, status, error, setInput, run, cancel, download, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const mode = resolveMode(spec.id, spec.preset?.mode);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickRef = useRef<number | null>(null);

  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [maxSeconds, setMaxSeconds] = useState(15);
  const [localError, setLocalError] = useState("");
  const [savedClip, setSavedClip] = useState<{ name: string; blob: Blob; url: string; mime: string } | null>(null);

  useEffect(() => {
    setInput({ options: { ...(input.options ?? {}), mode, audio: includeAudio, seconds: maxSeconds } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, includeAudio, maxSeconds]);

  const cleanupStream = () => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (liveVideoRef.current) liveVideoRef.current.srcObject = null;
  };

  useEffect(() => () => {
    cleanupStream();
    if (savedClip) URL.revokeObjectURL(savedClip.url);
  }, [savedClip]);

  const resultClip = useMemo(() => {
    const file = result?.files?.[0];
    if (!file) return null;
    return {
      name: file.name,
      blob: file.blob,
      url: URL.createObjectURL(file.blob),
      mime: file.blob.type,
    };
  }, [result]);

  useEffect(() => () => { if (resultClip) URL.revokeObjectURL(resultClip.url); }, [resultClip]);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    cleanupStream();
    setRecording(false);
  };

  const startRecording = async () => {
    setLocalError("");
    if (savedClip) {
      URL.revokeObjectURL(savedClip.url);
      setSavedClip(null);
    }

    try {
      if (!navigator.mediaDevices) {
        throw new Error("Media capture is unavailable in this browser. Use Chrome, Edge, or Firefox over HTTPS/localhost.");
      }

      let stream: MediaStream;
      let mimeType = "";

      if (mode === "voice-recorder") {
        if (!navigator.mediaDevices.getUserMedia) throw new Error("Microphone capture is unavailable.");
        const audioCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
        mimeType = typeof MediaRecorder !== "undefined" ? (audioCandidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "") : "";
        if (!mimeType) throw new Error("No supported microphone audio codec found in this browser.");
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } else {
        const codecs = detectCodecs();
        mimeType = codecs.preferred ?? "";
        if (!mimeType) throw new Error("No supported video recording codec found in this browser.");
        if (mode === "screen-recorder") {
          if (!navigator.mediaDevices.getDisplayMedia) throw new Error("Screen capture is unavailable in this browser.");
          stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: includeAudio });
        } else {
          if (!navigator.mediaDevices.getUserMedia) throw new Error("Camera capture is unavailable.");
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: includeAudio });
        }
      }

      streamRef.current = stream;
      if (liveVideoRef.current && mode !== "voice-recorder") {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play().catch(() => undefined);
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        cleanupStream();
        setRecording(false);
        if (blob.size > 0) {
          const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? (mode === "voice-recorder" ? "m4a" : "mp4") : "webm";
          const prefix = mode === "voice-recorder" ? "voice" : mode === "webcam-recorder" ? "webcam" : "screen";
          setSavedClip({ name: `${prefix}-recording.${ext}`, blob, url: URL.createObjectURL(blob), mime: mimeType });
        }
      };

      stream.getTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state === "recording") recorder.stop();
      }, { once: true });

      const startTime = Date.now();
      setElapsedSec(0);
      tickRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startTime) / 1000));
      }, 250);

      recorder.start(250);
      setRecording(true);
    } catch (cause) {
      cleanupStream();
      setRecording(false);
      setLocalError(cause instanceof Error ? cause.message : t("recorder.startFailed"));
    }
  };

  const activeClip = savedClip ?? resultClip;

  const saveBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const downloadClip = async () => {
    if (mode === "voice-recorder") {
      const source = savedClip ?? resultClip;
      if (!source) return;
      try {
        const wav = await toWav(source.blob);
        saveBlob(wav, `${spec.id}.wav`);
      } catch {
        setLocalError(t("recorder.wavFailed"));
      }
      return;
    }
    if (resultClip && !savedClip) {
      download(0);
      return;
    }
    if (!savedClip) return;
    const a = document.createElement("a");
    a.href = savedClip.url;
    a.download = savedClip.name;
    document.body.append(a);
    a.click();
    window.setTimeout(() => a.remove(), 800);
  };

  const modeIcon = mode === "voice-recorder" ? <Mic size={20} /> : mode === "webcam-recorder" ? <Camera size={20} /> : <Monitor size={20} />;

  return (
    <section className="feature-surface screen-recorder" aria-label={t("recorder.studioLabel")}>
      <div className="generic-surface">
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">{t("recorder.permissionGated")}</span>
              <strong>{spec.name}</strong>
            </div>
            <span className="chip tnum" style={{ color: recording ? "var(--danger-ink)" : undefined }}>
              {recording ? t("recorder.recTimer", { time: formatTimer(elapsedSec) }) : t("recorder.standby")}
            </span>
          </div>

          <div className="feature-surface__stage" style={{ minHeight: 260, padding: 14 }}>
            <video
              ref={liveVideoRef}
              playsInline
              muted
              style={{ width: "100%", maxHeight: 300, borderRadius: 10, display: recording && mode !== "voice-recorder" ? "block" : "none" }}
            />
            {(!recording || mode === "voice-recorder") && (
              <div className="pane__placeholder">
                <span className="empty-glyph">{modeIcon}</span>
                <strong>{recording ? t("recorder.recordingMic", { time: formatTimer(elapsedSec) }) : t("recorder.readyLocal")}</strong>
                <p className="muted">{t("recorder.permissionNote")}</p>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, alignItems: "center" }}>
            {mode !== "voice-recorder" && (
              <label className="check">
                <input type="checkbox" checked={includeAudio} disabled={recording} onChange={(e) => setIncludeAudio(e.target.checked)} />
                <span>{t("recorder.includeAudio")}</span>
              </label>
            )}
            <label className="option-field">
              <span className="option-label">{t("recorder.timedLimit")}</span>
              <input type="number" className="field tnum" min={1} max={300} value={maxSeconds} disabled={recording}
                onChange={(e) => setMaxSeconds(Math.max(1, Number(e.target.value) || 15))} />
            </label>
          </div>

          <div className="pane__actions">
            {recording ? (
              <button type="button" className="btn btn--danger" onClick={stopRecording}>
                <Square size={14} /> {t("recorder.stopSave")}
              </button>
            ) : (
              <button type="button" className="btn btn--primary" disabled={status === "running"} onClick={() => void startRecording()}>
                <Video size={15} /> {t("recorder.startRecording")}
              </button>
            )}

            {status === "running" ? (
              <button type="button" className="btn btn--quiet btn--sm" onClick={cancel}>{t("recorder.cancelTimed")}</button>
            ) : (
              <button type="button" className="btn btn--quiet btn--sm" disabled={recording} onClick={run}>
                {t("recorder.timedRun", { seconds: maxSeconds })}
              </button>
            )}
          </div>

          {(localError || error) && (
            <div className="output-error card">
              <strong>{t("recorder.captureNotice")}</strong>
              <p className="muted">{localError || error}</p>
            </div>
          )}
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("recorder.recordedClip")}</span>
              <strong>{activeClip ? activeClip.name : t("recorder.noRecording")}</strong>
            </div>
            {activeClip && (
              <button type="button" className="btn btn--primary btn--sm" onClick={downloadClip}>
                <Download size={14} /> {t("action.download")} ({formatBytes(activeClip.blob.size)})
              </button>
            )}
          </div>

          {activeClip ? (
            <div className="preview preview--media">
              {mode === "voice-recorder" ? (
                <audio controls src={activeClip.url} />
              ) : (
                <video controls src={activeClip.url} />
              )}
            </div>
          ) : (
            <div className="pane__placeholder">
              <span className="empty-glyph">{modeIcon}</span>
              <strong>{t("recorder.playbackAppears")}</strong>
              <p className="muted">{t("recorder.playbackHint")}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(ScreenRecorderSurface as FeatureSurface).managesOptions = true;
export default ScreenRecorderSurface;
