import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check, Copy, Download, FlipHorizontal, FlipVertical, Redo2, RotateCcw, RotateCw,
  Sparkles, Square, Undo2, Upload, ZoomIn, ZoomOut,
} from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";
import { EFFECT_NAMES } from "./helpers/effects";
import { canEncode } from "./helpers/canvas";

interface EditorDraft {
  aspect: string;
  degrees: number;
  flipH: boolean;
  flipV: boolean;
  width: number;
  height: number;
  effect: string;
  amount: number;
  radius: number;
  text: string;
  position: "bottom" | "top" | "center";
  textColor: string;
  frame: boolean;
  format: "png" | "jpeg" | "webp";
  quality: number;
}

const DEFAULT_DRAFT: EditorDraft = {
  aspect: "free",
  degrees: 0,
  flipH: false,
  flipV: false,
  width: 800,
  height: 600,
  effect: "",
  amount: 1,
  radius: 3,
  text: "",
  position: "bottom",
  textColor: "#ffffff",
  frame: false,
  format: "png",
  quality: 0.92,
};

const ASPECTS = [
  { value: "free", label: "image.editor.aspectFree" },
  { value: "1:1", label: "1:1" },
  { value: "4:5", label: "4:5" },
  { value: "16:9", label: "16:9" },
  { value: "4:3", label: "4:3" },
  { value: "3:2", label: "3:2" },
];

async function readNaturalSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth || 1, height: img.naturalHeight || 1 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

async function makeSamplePhoto(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, "#1d3557");
    sky.addColorStop(0.55, "#e76f51");
    sky.addColorStop(1, "#f4a261");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 900, 600);
    ctx.fillStyle = "#ffe8d6";
    ctx.beginPath();
    ctx.arc(640, 220, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1d1c1a";
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(0, 420);
    ctx.lineTo(260, 310);
    ctx.lineTo(520, 440);
    ctx.lineTo(740, 340);
    ctx.lineTo(900, 430);
    ctx.lineTo(900, 600);
    ctx.closePath();
    ctx.fill();
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create sample image."))), "image/png");
  });
  return new File([blob], "sunset-sample.png", { type: "image/png" });
}

function toToolOptions(d: EditorDraft, natural: { width: number; height: number } | null): Record<string, unknown> {
  const resized = natural && (d.width !== natural.width || d.height !== natural.height);
  return {
    aspect: d.aspect === "free" ? undefined : d.aspect,
    degrees: d.degrees,
    flipH: d.flipH,
    flipV: d.flipV,
    width: resized ? Math.max(1, d.width) : undefined,
    height: resized ? Math.max(1, d.height) : undefined,
    effect: d.effect || undefined,
    amount: d.amount,
    radius: d.radius,
    text: d.text.trim() || undefined,
    position: d.position,
    textColor: d.textColor,
    frame: d.frame,
    format: d.format,
    quality: d.quality,
  };
}

function PhotoEditorSurface({ input, result, status, progress, error, setInput, run, cancel, download, copy, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const fileRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<EditorDraft[]>([DEFAULT_DRAFT]);
  const [histIdx, setHistIdx] = useState(0);
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [viewMode, setViewMode] = useState<"edited" | "original">("edited");
  const [webpOk, setWebpOk] = useState<boolean | null>(null);
  const [formatNotice, setFormatNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const draft = history[histIdx] ?? DEFAULT_DRAFT;
  const sourceFile = input.files?.[0];

  const sourceUrl = useMemo(() => (sourceFile ? URL.createObjectURL(sourceFile) : ""), [sourceFile]);
  const resultUrl = useMemo(() => {
    const data = result?.preview?.data;
    const blob = data instanceof Blob ? data : result?.files?.[0]?.blob;
    return blob ? URL.createObjectURL(blob) : "";
  }, [result]);

  useEffect(() => () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); }, [sourceUrl]);
  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  useEffect(() => {
    let active = true;
    if (!sourceFile) {
      setNatural(null);
      return;
    }
    void readNaturalSize(sourceFile).then((dims) => {
      if (!active || !dims) return;
      setNatural(dims);
      const initial: EditorDraft = { ...DEFAULT_DRAFT, width: dims.width, height: dims.height };
      setHistory([initial]);
      setHistIdx(0);
      setInput({ options: toToolOptions(initial, dims) });
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceFile]);

  const commit = useCallback((patch: Partial<EditorDraft>) => {
    setHistory((prev) => {
      const current = prev[histIdx] ?? DEFAULT_DRAFT;
      const next: EditorDraft = { ...current, ...patch };
      const sliced = prev.slice(0, histIdx + 1);
      const updated = [...sliced, next].slice(-40);
      setHistIdx(updated.length - 1);
      setInput({ options: toToolOptions(next, natural) });
      return updated;
    });
  }, [histIdx, natural, setInput]);

  // Probe WebP encode support once. WebP is offered only when this browser writes real WebP bytes.
  useEffect(() => {
    let active = true;
    void canEncode("webp").then((ok) => {
      if (active) setWebpOk(ok);
    });
    return () => { active = false; };
  }, []);

  // A WebP choice that this browser cannot write moves to PNG, with a notice.
  useEffect(() => {
    if (webpOk === false && draft.format === "webp") {
      commit({ format: "png" });
      setFormatNotice("This browser cannot save WebP images. PNG is selected.");
    }
  }, [webpOk, draft.format, commit]);

  const undo = useCallback(() => {
    if (histIdx <= 0) return;
    const nextIdx = histIdx - 1;
    setHistIdx(nextIdx);
    setInput({ options: toToolOptions(history[nextIdx], natural) });
  }, [histIdx, history, natural, setInput]);

  const redo = useCallback(() => {
    if (histIdx >= history.length - 1) return;
    const nextIdx = histIdx + 1;
    setHistIdx(nextIdx);
    setInput({ options: toToolOptions(history[nextIdx], natural) });
  }, [histIdx, history, natural, setInput]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const pickFile = (file?: File) => {
    if (!file) return;
    setInput({ files: [file] });
  };

  const resetEdits = () => {
    const base: EditorDraft = natural
      ? { ...DEFAULT_DRAFT, width: natural.width, height: natural.height }
      : DEFAULT_DRAFT;
    setHistory([base]);
    setHistIdx(0);
    setInput({ options: toToolOptions(base, natural) });
  };

  const loadSample = async () => {
    const sample = await makeSamplePhoto();
    setInput({ files: [sample] });
  };

  const liveCssFilter = useMemo(() => {
    const parts: string[] = [];
    if (draft.effect === "grayscale" || draft.effect === "noir") parts.push("grayscale(1)");
    if (draft.effect === "sepia" || draft.effect === "warm") parts.push(`sepia(${draft.amount})`);
    if (draft.effect === "invert") parts.push("invert(1)");
    if (draft.effect === "blur") parts.push(`blur(${Math.max(1, draft.radius)}px)`);
    if (draft.effect === "hue") parts.push("hue-rotate(60deg)");
    if (draft.effect === "faded" || draft.effect === "matte") parts.push("contrast(0.85) brightness(1.08)");
    return parts.join(" ");
  }, [draft.effect, draft.amount, draft.radius]);

  const activeUrl = viewMode === "original" ? sourceUrl : (resultUrl || sourceUrl);
  const usingLiveCss = viewMode === "edited" && !resultUrl && Boolean(sourceUrl);

  const handleCopyInfo = () => {
    const summary = result?.metadata
      ? `${sourceFile?.name ?? "image"} → ${result.metadata.width}×${result.metadata.height} (${result.metadata.format})`
      : `${sourceFile?.name ?? "image"} (${draft.width}×${draft.height})`;
    copy(summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="feature-surface photo-editor" aria-label={t("image.editor.label")}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={t("image.editor.choosePhoto")}
        onChange={(e) => {
          pickFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Top Studio Toolbar */}
      <div className="pane" style={{ minHeight: "auto", padding: "12px 16px" }}>
        <div className="pane__actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> {sourceFile ? t("image.editor.replacePhoto") : t("image.editor.choosePhoto")}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => void loadSample()}>
            <Sparkles size={14} /> {t("image.compress.sample")}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" disabled={histIdx <= 0} onClick={undo} title={t("image.editor.undoTitle")}>
            <Undo2 className="icon-flip" size={14} /> {t("action.undo")}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" disabled={histIdx >= history.length - 1} onClick={redo} title={t("image.editor.redoTitle")}>
            <Redo2 className="icon-flip" size={14} /> {t("action.redo")}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" disabled={!sourceFile} onClick={resetEdits}>
            <RotateCcw size={14} /> {t("action.reset")}
          </button>

          <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <button type="button" className={`chip${zoom === "fit" ? " is-active" : ""}`} onClick={() => setZoom("fit")}>{t("image.editor.fit")}</button>
            <button type="button" className={`chip${zoom === 1 ? " is-active" : ""}`} onClick={() => setZoom(1)}>100%</button>
            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={t("action.zoomOut")}
              onClick={() => setZoom((z) => Math.max(0.25, Number(((z === "fit" ? 1 : z) - 0.25).toFixed(2))))}>
              <ZoomOut size={14} />
            </button>
            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={t("action.zoomIn")}
              onClick={() => setZoom((z) => Math.min(3, Number(((z === "fit" ? 1 : z) + 0.25).toFixed(2))))}>
              <ZoomIn size={14} />
            </button>
          </span>

          {status === "running" ? (
            <button type="button" className="btn btn--quiet btn--sm" onClick={cancel}>
              <Square size={14} /> {t("action.cancel")}
            </button>
          ) : (
            <button type="button" className="btn btn--primary btn--sm" disabled={!sourceFile} onClick={run}>
              {t("image.editor.apply")}
            </button>
          )}
        </div>
      </div>

      <div className="surface-grid">
        {/* Stage */}
        <div className="pane" style={{ minHeight: 460 }}>
          <div className="pane__head">
            <div>
              <span className="micro">{t("image.editor.canvas")}</span>
              <strong>{sourceFile ? sourceFile.name : t("image.editor.noPhoto")}</strong>
            </div>
            {resultUrl && (
              <div className="pane__tabs" style={{ marginBottom: 0, width: 180 }}>
                <button type="button" className={viewMode === "edited" ? "is-active" : ""} onClick={() => setViewMode("edited")}>{t("image.editor.edited")}</button>
                <button type="button" className={viewMode === "original" ? "is-active" : ""} onClick={() => setViewMode("original")}>{t("image.editor.original")}</button>
              </div>
            )}
          </div>

          {!sourceFile ? (
            <div
              className="dropzone card"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pickFile(e.dataTransfer.files[0]);
              }}
            >
              <Upload size={24} />
              <strong>{t("image.editor.dropTitle")}</strong>
              <span className="muted">{t("image.editor.dropHint")}</span>
              <div className="dropzone__actions">
                <button type="button" className="btn btn--primary btn--sm" onClick={() => fileRef.current?.click()}>{t("image.compress.chooseOne")}</button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => void loadSample()}>{t("image.editor.loadSample")}</button>
              </div>
            </div>
          ) : (
            <div
              className="feature-surface__stage"
              style={{ flex: 1, overflow: "auto", padding: 20, position: "relative" }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pickFile(e.dataTransfer.files[0]);
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "inline-block",
                  padding: usingLiveCss && draft.frame ? 12 : 0,
                  background: usingLiveCss && draft.frame ? "#f3f0e8" : "transparent",
                  borderRadius: usingLiveCss && draft.frame ? 8 : 0,
                  boxShadow: usingLiveCss && draft.frame ? "var(--shadow-2)" : "none",
                }}
              >
                <img
                  src={activeUrl}
                  alt={viewMode === "original" ? t("image.editor.originalPhoto") : t("image.editor.editedPhoto")}
                  style={{
                    maxWidth: zoom === "fit" ? "100%" : "none",
                    maxHeight: zoom === "fit" ? "54vh" : "none",
                    width: zoom === "fit" ? undefined : `${Math.round((natural?.width ?? 600) * zoom)}px`,
                    borderRadius: 6,
                    transform: usingLiveCss
                      ? `rotate(${draft.degrees}deg) scaleX(${draft.flipH ? -1 : 1}) scaleY(${draft.flipV ? -1 : 1})`
                      : undefined,
                    filter: usingLiveCss ? liveCssFilter : undefined,
                    transition: "transform 0.16s ease",
                  }}
                />
                {usingLiveCss && draft.text.trim() && (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      transform: "translateX(-50%)",
                      bottom: draft.position === "bottom" ? 16 : undefined,
                      top: draft.position === "top" ? 16 : draft.position === "center" ? "50%" : undefined,
                      padding: "4px 12px",
                      borderRadius: 6,
                      background: "rgba(17,24,39,0.72)",
                      color: draft.textColor,
                      fontWeight: 700,
                      fontSize: 14,
                      pointerEvents: "none",
                    }}
                  >
                    {draft.text}
                  </div>
                )}
              </div>
            </div>
          )}

          {status === "running" && (
            <div className="workspace-progress">
              <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max(8, progress)}%` }} /></div>
              <span className="micro tnum">{t("image.editor.applying", { percent: Math.round(progress) })}</span>
            </div>
          )}

          {error && (
            <div className="output-error card" style={{ marginTop: 12 }}>
              <strong>{t("image.editor.editFailed")}</strong>
              <p className="muted">{error}</p>
            </div>
          )}

          {result && (
            <div className="output-actions" style={{ marginTop: 14, marginBottom: 0 }}>
              <button type="button" className="btn btn--quiet btn--sm" onClick={handleCopyInfo}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("tool.copied") : t("image.editor.copyInfo")}
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => download(0)}>
                <Download size={14} /> {t("action.download")} {result.files?.[0]?.name ?? "edited.png"}
              </button>
              {result.metadata && (
                <span className="micro tnum" style={{ marginLeft: "auto", alignSelf: "center" }}>
                  {String(result.metadata.width)}×{String(result.metadata.height)} · {String(result.metadata.format).toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Inspector / Controls */}
        <div className="pane" style={{ minHeight: 460, gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 4 }}>
            <div>
              <span className="micro">{t("image.editor.adjustments")}</span>
              <strong>{t("image.editor.adjustmentsTitle")}</strong>
            </div>
          </div>

          <div className="option-field">
            <span className="option-label">{t("image.editor.transform")}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => commit({ degrees: (draft.degrees - 90 + 360) % 360 })}>
                <RotateCcw size={13} /> -90°
              </button>
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => commit({ degrees: (draft.degrees + 90) % 360 })}>
                <RotateCw size={13} /> +90°
              </button>
              <button type="button" className={`chip${draft.flipH ? " is-active" : ""}`} aria-pressed={draft.flipH} onClick={() => commit({ flipH: !draft.flipH })}>
                <FlipHorizontal size={13} /> {t("image.editor.flipH")}
              </button>
              <button type="button" className={`chip${draft.flipV ? " is-active" : ""}`} aria-pressed={draft.flipV} onClick={() => commit({ flipV: !draft.flipV })}>
                <FlipVertical size={13} /> {t("image.editor.flipV")}
              </button>
            </div>
          </div>

          <div className="option-field">
            <span className="option-label">{t("image.editor.cropAspect")}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ASPECTS.map((a) => (
                <button key={a.value} type="button" className={`chip${draft.aspect === a.value ? " is-active" : ""}`}
                  aria-pressed={draft.aspect === a.value} onClick={() => commit({ aspect: a.value })}>
                  {a.value === "free" ? t(a.label) : a.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label className="option-field">
              <span className="option-label">{t("image.editor.width")}</span>
              <input type="number" className="field tnum" min={1} max={16384} value={Math.max(1, draft.width)}
                onChange={(e) => {
                  const w = Math.max(1, Number(e.target.value) || 1);
                  const h = natural ? Math.max(1, Math.round((w * natural.height) / natural.width)) : draft.height;
                  commit({ width: w, height: h });
                }} />
            </label>
            <label className="option-field">
              <span className="option-label">{t("image.editor.height")}</span>
              <input type="number" className="field tnum" min={1} max={16384} value={Math.max(1, draft.height)}
                onChange={(e) => commit({ height: Math.max(1, Number(e.target.value) || 1) })} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label className="option-field">
              <span className="option-label">{t("image.editor.filterCount", { count: EFFECT_NAMES.length })}</span>
              <select className="field" value={draft.effect} onChange={(e) => commit({ effect: e.target.value })}>
                <option value="">{t("common.none")}</option>
                {EFFECT_NAMES.map((effect) => <option key={effect} value={effect}>{effect}</option>)}
              </select>
            </label>
            <label className="option-field">
              <span className="option-label" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("image.editor.intensity")}</span>
                <span className="micro tnum">{Math.round(draft.amount * 100)}%</span>
              </span>
              <input type="range" min={0} max={1} step={0.05} value={draft.amount}
                onChange={(e) => commit({ amount: Number(e.target.value) })} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 10 }}>
            <label className="option-field">
              <span className="option-label">{t("image.editor.caption")}</span>
              <input type="text" className="field" value={draft.text} placeholder={t("image.editor.captionPlaceholder")}
                onChange={(e) => commit({ text: e.target.value })} />
            </label>
            <label className="option-field">
              <span className="option-label">{t("image.editor.position")}</span>
              <select className="field" value={draft.position} onChange={(e) => commit({ position: e.target.value as EditorDraft["position"] })}>
                <option value="bottom">{t("image.editor.positionBottom")}</option>
                <option value="top">{t("image.editor.positionTop")}</option>
                <option value="center">{t("image.editor.positionCenter")}</option>
              </select>
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, alignItems: "center" }}>
            <label className="check" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={draft.frame} onChange={(e) => commit({ frame: e.target.checked })} />
              <span>{t("image.editor.galleryFrame")}</span>
            </label>
            <label className="option-field">
              <span className="option-label">{t("image.editor.exportFormat")}</span>
              <select className="field" value={draft.format} onChange={(e) => { setFormatNotice(""); commit({ format: e.target.value as EditorDraft["format"] }); }}>
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
                {webpOk === true && <option value="webp">WebP</option>}
              </select>
            </label>
            {formatNotice && <p className="micro output-notice" role="status" style={{ gridColumn: "1 / -1" }}>{formatNotice}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

(PhotoEditorSurface as FeatureSurface).managesOptions = true;
export default PhotoEditorSurface;
