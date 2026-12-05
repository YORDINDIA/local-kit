import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Plus, Shuffle, Sparkles, Square, Trash2 } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { backgroundCss, conicGradient, linearGradient, meshGradientCss, noiseSvg, patternCss, radialGradient } from "./helpers/css";
import { t as coreT } from "../../core/i18n";

const PRESETS: Array<{ labelKey: string; colors: string[]; angle: number }> = [
  { labelKey: "tool.gradient.presetDusk", colors: ["#ff5a1f", "#7c3aed", "#1d1c1a"], angle: 135 },
  { labelKey: "tool.gradient.presetOcean", colors: ["#0ea5e9", "#2e8f96", "#0f172a"], angle: 145 },
  { labelKey: "tool.gradient.presetEmber", colors: ["#f97316", "#ef4444", "#450a0a"], angle: 120 },
  { labelKey: "tool.gradient.presetMint", colors: ["#10b981", "#2dd4bf", "#ecfdf5"], angle: 135 },
  { labelKey: "tool.gradient.presetSlate", colors: ["#64748b", "#334155", "#0f172a"], angle: 160 },
  { labelKey: "tool.gradient.presetAurora", colors: ["#a855f7", "#06b6d4", "#22c55e"], angle: 115 },
];

const CSS_MODES = new Set(["gradient-generator", "css-pattern-generator", "css-noise-generator"]);

function randomHex(): string {
  const n = Math.floor(Math.random() * 0xffffff);
  return `#${n.toString(16).padStart(6, "0")}`;
}

function parseColors(raw: unknown, fallback: string[]): string[] {
  if (Array.isArray(raw)) {
    const list = raw.map(String).filter(Boolean);
    return list.length >= 2 ? list : fallback;
  }
  if (typeof raw === "string" && raw.trim()) {
    const list = raw.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
    return list.length >= 2 ? list : fallback;
  }
  return fallback;
}

function BackgroundGeneratorSurface({ spec, input, result, status, error, setInput, run, cancel, download, copy, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const mode = String(opts.mode ?? spec.preset?.mode ?? "background-generator");
  const isCssOnly = CSS_MODES.has(mode);

  const [colors, setColors] = useState<string[]>(() => parseColors(opts.colors, PRESETS[0].colors));
  const [angle, setAngle] = useState<number>(() => Number(opts.angle ?? 135));
  const [gradType, setGradType] = useState<"linear" | "radial" | "conic">(() => (String(opts.type ?? "linear") as "linear" | "radial" | "conic"));
  const [style, setStyle] = useState<string>(() => String(opts.style ?? "wallpaper"));
  const [pattern, setPattern] = useState<string>(() => String(opts.pattern ?? "dots"));
  const [tileSize, setTileSize] = useState<number>(() => Number(opts.size ?? (mode === "css-pattern-generator" ? 24 : 48)));
  const [layers, setLayers] = useState<number>(() => Number(opts.layers ?? 5));
  const [seed, setSeed] = useState<number>(() => Number(opts.seed ?? 1));
  const [width, setWidth] = useState<number>(() => Number(opts.width ?? 1920));
  const [height, setHeight] = useState<number>(() => Number(opts.height ?? 1080));
  const [noiseType, setNoiseType] = useState<string>(() => String(opts.type ?? "fractalNoise"));
  const [frequency, setFrequency] = useState<number>(() => Number(opts.frequency ?? 0.75));
  const [octaves, setOctaves] = useState<number>(() => Number(opts.octaves ?? 3));
  const [opacity, setOpacity] = useState<number>(() => Number(opts.opacity ?? 0.35));
  const [intensity, setIntensity] = useState<number>(() => Number(opts.intensity ?? 60));
  const [grainScale, setGrainScale] = useState<number>(() => Number(opts.scale ?? 1));
  const [monochrome, setMonochrome] = useState<boolean>(() => opts.monochrome !== false);
  const [wallpaperNoise, setWallpaperNoise] = useState<boolean>(() => opts.noise !== false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setInput({
      options: {
        ...opts,
        mode,
        colors: mode === "gradient-generator" || mode === "css-pattern-generator" ? colors : colors.join(", "),
        angle,
        type: mode === "css-noise-generator" ? noiseType : gradType,
        style,
        pattern,
        size: tileSize,
        layers,
        seed,
        width,
        height,
        frequency,
        octaves,
        opacity,
        intensity,
        scale: grainScale,
        monochrome,
        noise: wallpaperNoise,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, colors, angle, gradType, style, pattern, tileSize, layers, seed, width, height, noiseType, frequency, octaves, opacity, intensity, grainScale, monochrome, wallpaperNoise]);

  const liveCss = useMemo(() => {
    try {
      if (mode === "gradient-generator") {
        if (gradType === "radial") return `background: ${radialGradient(colors)};`;
        if (gradType === "conic") return `background: ${conicGradient(colors, angle)};`;
        return `background: ${linearGradient(colors, angle)};`;
      }
      if (mode === "css-pattern-generator" || mode === "pattern-generator") {
        return patternCss(pattern, colors, tileSize);
      }
      if (mode === "mesh-gradient-generator") {
        return meshGradientCss(colors, layers);
      }
      if (mode === "css-noise-generator" || mode === "noise-texture-generator") {
        const svg = noiseSvg({ type: noiseType, frequency, octaves, seed, opacity: mode === "noise-texture-generator" ? Math.min(1, intensity / 255) : opacity });
        return `background-color: ${colors[0]};\nbackground-image: url("data:image/svg+xml,${encodeURIComponent(svg)}");`;
      }
      return backgroundCss(style === "wallpaper" ? "linear" : style, { colors, angle, layers, pattern, size: tileSize, frequency, octaves, seed, opacity });
    } catch {
      return `background: ${colors[0] ?? "#ff5a1f"};`;
    }
  }, [mode, gradType, colors, angle, pattern, tileSize, layers, noiseType, frequency, octaves, seed, opacity, intensity, style]);

  const previewStyle = useMemo(() => {
    const out: Record<string, string> = {};
    for (const line of liveCss.split("\n")) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const prop = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim().replace(/;$/, "");
      const camel = prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
      out[camel] = val;
    }
    return out;
  }, [liveCss]);

  const resultUrl = useMemo(() => {
    const data = result?.preview?.data;
    const blob = data instanceof Blob ? data : result?.files?.[0]?.blob;
    return blob ? URL.createObjectURL(blob) : "";
  }, [result]);

  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  const randomize = () => {
    setColors([randomHex(), randomHex(), randomHex()]);
    setAngle(Math.floor(Math.random() * 360));
    setSeed(Math.floor(Math.random() * 9000) + 1);
  };

  const handleCopy = () => {
    copy(liveCss);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const downloadCss = () => {
    const url = URL.createObjectURL(new Blob([liveCss], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${spec.id}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isPatternMode = mode === "pattern-generator" || mode === "css-pattern-generator" || (mode === "background-generator" && style === "pattern");
  const isNoiseMode = mode === "noise-texture-generator" || mode === "css-noise-generator" || (mode === "background-generator" && style === "noise");
  const isMeshMode = mode === "mesh-gradient-generator" || (mode === "background-generator" && style === "mesh");

  return (
    <section className="feature-surface background-generator" aria-label={t("tool.gradient.studioAria")}>
      <div className="generic-surface">
        {/* Left: Controls */}
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">{t("tool.gradient.generatorTag")}</span>
              <strong>{spec.name}</strong>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={randomize}>
              <Shuffle size={14} /> {t("tool.gradient.randomize")}
            </button>
          </div>

          {/* Curated Presets */}
          <div className="option-field">
            <span className="option-label">{t("tool.gradient.presets")}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {PRESETS.map((p) => (
                <button
                  key={p.labelKey}
                  type="button"
                  className="chip"
                  onClick={() => { setColors(p.colors); setAngle(p.angle); }}
                >
                  <span style={{ width: 12, height: 12, borderRadius: "50%", background: `linear-gradient(135deg, ${p.colors[0]}, ${p.colors[1]})` }} />
                  {t(p.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {mode === "background-generator" && (
            <label className="option-field">
              <span className="option-label">{t("tool.gradient.style")}</span>
              <select className="field" value={style} onChange={(e) => setStyle(e.target.value)}>
                <option value="wallpaper">{t("tool.gradient.styleWallpaper")}</option>
                <option value="linear">{t("tool.gradient.styleLinear")}</option>
                <option value="mesh">{t("tool.gradient.styleMesh")}</option>
                <option value="pattern">{t("tool.gradient.pattern")}</option>
                <option value="noise">{t("tool.gradient.styleNoise")}</option>
              </select>
            </label>
          )}

          {mode === "gradient-generator" && (
            <div className="pane__tabs" style={{ marginBottom: 0 }}>
              {(["linear", "radial", "conic"] as const).map((kind) => (
                <button key={kind} type="button" className={gradType === kind ? "is-active" : ""} onClick={() => setGradType(kind)}>
                  {kind === "linear" ? t("tool.gradient.typeLinear") : kind === "radial" ? t("tool.gradient.typeRadial") : t("tool.gradient.typeConic")}
                </button>
              ))}
            </div>
          )}

          {/* Color Stops */}
          {mode !== "css-noise-generator" && (
            <div className="option-field">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="option-label">{t("tool.gradient.colorStops", { count: colors.length })}</span>
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  disabled={colors.length >= 6}
                  onClick={() => setColors([...colors, randomHex()])}
                >
                  <Plus size={13} /> {t("tool.gradient.addStop")}
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {colors.map((c, idx) => (
                  <div key={idx} className="card" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 8px", borderRadius: 10 }}>
                    <input
                      type="color"
                      aria-label={t("tool.gradient.colorStopAria", { n: idx + 1 })}
                      value={/^#[0-9a-f]{6}$/i.test(c) ? c : "#ff5a1f"}
                      onChange={(e) => setColors(colors.map((cur, i) => (i === idx ? e.target.value : cur)))}
                      style={{ width: 28, height: 28, border: 0, padding: 0, background: "none" }}
                    />
                    <span className="micro">{c}</span>
                    {colors.length > 2 && (
                      <button type="button" aria-label={t("tool.gradient.removeStopAria")} onClick={() => setColors(colors.filter((_, i) => i !== idx))}>
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(mode === "gradient-generator" && gradType !== "radial") || (mode === "background-generator" && (style === "wallpaper" || style === "linear")) ? (
            <label className="option-field">
              <span className="option-label" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("tool.gradient.angle")}</span>
                <span className="micro tnum">{angle}°</span>
              </span>
              <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
            </label>
          ) : null}

          {isPatternMode && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">{t("tool.gradient.pattern")}</span>
                <select className="field" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                  <option value="dots">{t("tool.gradient.patternDots")}</option>
                  <option value="grid">{t("tool.gradient.patternGrid")}</option>
                  <option value="stripes">{t("tool.gradient.patternStripes")}</option>
                  <option value="checks">{t("tool.gradient.patternChecks")}</option>
                  {mode === "css-pattern-generator" && <option value="waves">{t("tool.gradient.patternWaves")}</option>}
                </select>
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.gradient.tileSizePx")}</span>
                <input type="number" className="field tnum" min={4} max={500} value={tileSize} onChange={(e) => setTileSize(Number(e.target.value) || 24)} />
              </label>
            </div>
          )}

          {isMeshMode && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">{t("tool.gradient.meshLayers")}</span>
                <input type="number" className="field tnum" min={2} max={16} value={layers} onChange={(e) => setLayers(Number(e.target.value) || 4)} />
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.css.seed")}</span>
                <input type="number" className="field tnum" min={0} max={9999} value={seed} onChange={(e) => setSeed(Number(e.target.value) || 1)} />
              </label>
            </div>
          )}

          {isNoiseMode && (
            mode === "css-noise-generator" ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.noiseType")}</span>
                  <select className="field" value={noiseType} onChange={(e) => setNoiseType(e.target.value)}>
                    <option value="fractalNoise">{t("tool.gradient.noiseFractal")}</option>
                    <option value="turbulence">{t("tool.gradient.noiseTurbulence")}</option>
                  </select>
                </label>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.frequency")}</span>
                  <input type="number" className="field tnum" min={0.05} max={4} step={0.05} value={frequency} onChange={(e) => setFrequency(Number(e.target.value) || 0.75)} />
                </label>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.octaves")}</span>
                  <input type="number" className="field tnum" min={1} max={8} value={octaves} onChange={(e) => setOctaves(Number(e.target.value) || 3)} />
                </label>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.opacity")}</span>
                  <input type="number" className="field tnum" min={0} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value) || 0.35)} />
                </label>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.intensityValue", { value: intensity })}</span>
                  <input type="range" min={5} max={255} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} />
                </label>
                <label className="option-field">
                  <span className="option-label">{t("tool.gradient.grainScalePx")}</span>
                  <input type="number" className="field tnum" min={1} max={20} value={grainScale} onChange={(e) => setGrainScale(Number(e.target.value) || 1)} />
                </label>
                <label className="check">
                  <input type="checkbox" checked={monochrome} onChange={(e) => setMonochrome(e.target.checked)} />
                  <span>{t("tool.gradient.monochromeGrain")}</span>
                </label>
              </div>
            )
          )}

          {mode === "background-generator" && style === "wallpaper" && (
            <label className="check">
              <input type="checkbox" checked={wallpaperNoise} onChange={(e) => setWallpaperNoise(e.target.checked)} />
              <span>{t("tool.gradient.addGrain")}</span>
            </label>
          )}

          {!isCssOnly && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">{t("tool.gradient.widthPx")}</span>
                <input type="number" className="field tnum" min={64} max={16384} value={width} onChange={(e) => setWidth(Number(e.target.value) || 1920)} />
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.gradient.heightPx")}</span>
                <input type="number" className="field tnum" min={64} max={16384} value={height} onChange={(e) => setHeight(Number(e.target.value) || 1080)} />
              </label>
            </div>
          )}

          <div className="pane__actions">
            {status === "running" ? (
              <button type="button" className="btn btn--quiet" onClick={cancel}>
                <Square size={14} /> {t("action.cancel")}
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={run}>
                <Sparkles size={15} /> {isCssOnly ? t("tool.gradient.generateCss") : t("tool.gradient.generatePng")}
              </button>
            )}
            <button type="button" className="btn btn--quiet btn--sm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("tool.css.copiedCss") : t("tool.css.copyCss")}
            </button>
            {(mode === "css-pattern-generator" || mode === "css-noise-generator" || mode === "gradient-generator") && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={downloadCss}>
                <Download size={14} /> {t("tool.css.downloadCss")}
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Preview & CSS */}
        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("tool.gradient.liveCanvas")}</span>
              <strong>{isCssOnly ? t("tool.gradient.pureCssPreview") : `${width} × ${height} px`}</strong>
            </div>
            {result?.files?.[0] && (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => download(0)}>
                <Download size={14} /> {t("tool.gradient.downloadPng")}
              </button>
            )}
          </div>

          {error && (
            <div className="output-error card">
              <strong>{t("tool.gradient.renderFailed")}</strong>
              <p className="muted">{error}</p>
            </div>
          )}

          <div
            style={{
              height: 240,
              borderRadius: 14,
              border: "1px solid var(--rule)",
              boxShadow: "var(--shadow-1)",
              ...previewStyle,
            }}
          />

          {resultUrl && (
            <div className="preview preview--image" style={{ marginTop: 12 }}>
              <img src={resultUrl} alt={t("tool.gradient.renderedAlt")} style={{ maxHeight: 200 }} />
            </div>
          )}

          <pre className="preview preview--text" style={{ marginTop: 12, maxHeight: 150 }}>
            {liveCss}
          </pre>
        </div>
      </div>
    </section>
  );
}

(BackgroundGeneratorSurface as FeatureSurface).managesOptions = true;
export default BackgroundGeneratorSurface;
