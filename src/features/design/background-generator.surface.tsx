import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Plus, Shuffle, Sparkles, Square, Trash2 } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { backgroundCss, conicGradient, linearGradient, meshGradientCss, noiseSvg, patternCss, radialGradient } from "./helpers/css";

const PRESETS: Array<{ name: string; colors: string[]; angle: number }> = [
  { name: "Dusk", colors: ["#ff5a1f", "#7c3aed", "#1d1c1a"], angle: 135 },
  { name: "Ocean", colors: ["#0ea5e9", "#2e8f96", "#0f172a"], angle: 145 },
  { name: "Ember", colors: ["#f97316", "#ef4444", "#450a0a"], angle: 120 },
  { name: "Mint", colors: ["#10b981", "#2dd4bf", "#ecfdf5"], angle: 135 },
  { name: "Slate", colors: ["#64748b", "#334155", "#0f172a"], angle: 160 },
  { name: "Aurora", colors: ["#a855f7", "#06b6d4", "#22c55e"], angle: 115 },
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

function BackgroundGeneratorSurface({ spec, input, result, status, error, setInput, run, cancel, download, copy }: FeatureSurfaceProps) {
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
    <section className="feature-surface background-generator" aria-label="Background and gradient studio">
      <div className="generic-surface">
        {/* Left: Controls */}
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">Design generator</span>
              <strong>{spec.name}</strong>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={randomize}>
              <Shuffle size={14} /> Randomize
            </button>
          </div>

          {/* Curated Presets */}
          <div className="option-field">
            <span className="option-label">Presets</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className="chip"
                  onClick={() => { setColors(p.colors); setAngle(p.angle); }}
                >
                  <span style={{ width: 12, height: 12, borderRadius: "50%", background: `linear-gradient(135deg, ${p.colors[0]}, ${p.colors[1]})` }} />
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {mode === "background-generator" && (
            <label className="option-field">
              <span className="option-label">Style</span>
              <select className="field" value={style} onChange={(e) => setStyle(e.target.value)}>
                <option value="wallpaper">Wallpaper (Linear + Grain)</option>
                <option value="linear">Linear gradient</option>
                <option value="mesh">Mesh gradient</option>
                <option value="pattern">Pattern</option>
                <option value="noise">Noise texture</option>
              </select>
            </label>
          )}

          {mode === "gradient-generator" && (
            <div className="pane__tabs" style={{ marginBottom: 0 }}>
              {(["linear", "radial", "conic"] as const).map((t) => (
                <button key={t} type="button" className={gradType === t ? "is-active" : ""} onClick={() => setGradType(t)}>
                  {t[0].toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          )}

          {/* Color Stops */}
          {mode !== "css-noise-generator" && (
            <div className="option-field">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="option-label">Color stops ({colors.length})</span>
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  disabled={colors.length >= 6}
                  onClick={() => setColors([...colors, randomHex()])}
                >
                  <Plus size={13} /> Add stop
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {colors.map((c, idx) => (
                  <div key={idx} className="card" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 8px", borderRadius: 10 }}>
                    <input
                      type="color"
                      aria-label={`Color stop ${idx + 1}`}
                      value={/^#[0-9a-f]{6}$/i.test(c) ? c : "#ff5a1f"}
                      onChange={(e) => setColors(colors.map((cur, i) => (i === idx ? e.target.value : cur)))}
                      style={{ width: 28, height: 28, border: 0, padding: 0, background: "none" }}
                    />
                    <span className="micro">{c}</span>
                    {colors.length > 2 && (
                      <button type="button" aria-label="Remove color stop" onClick={() => setColors(colors.filter((_, i) => i !== idx))}>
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
                <span>Angle</span>
                <span className="micro tnum">{angle}°</span>
              </span>
              <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
            </label>
          ) : null}

          {isPatternMode && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">Pattern</span>
                <select className="field" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                  <option value="dots">Dots</option>
                  <option value="grid">Grid</option>
                  <option value="stripes">Stripes</option>
                  <option value="checks">Checks</option>
                  {mode === "css-pattern-generator" && <option value="waves">Waves</option>}
                </select>
              </label>
              <label className="option-field">
                <span className="option-label">Tile size (px)</span>
                <input type="number" className="field tnum" min={4} max={500} value={tileSize} onChange={(e) => setTileSize(Number(e.target.value) || 24)} />
              </label>
            </div>
          )}

          {isMeshMode && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">Mesh layers</span>
                <input type="number" className="field tnum" min={2} max={16} value={layers} onChange={(e) => setLayers(Number(e.target.value) || 4)} />
              </label>
              <label className="option-field">
                <span className="option-label">Seed</span>
                <input type="number" className="field tnum" min={0} max={9999} value={seed} onChange={(e) => setSeed(Number(e.target.value) || 1)} />
              </label>
            </div>
          )}

          {isNoiseMode && (
            mode === "css-noise-generator" ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Noise type</span>
                  <select className="field" value={noiseType} onChange={(e) => setNoiseType(e.target.value)}>
                    <option value="fractalNoise">Fractal noise</option>
                    <option value="turbulence">Turbulence</option>
                  </select>
                </label>
                <label className="option-field">
                  <span className="option-label">Frequency</span>
                  <input type="number" className="field tnum" min={0.05} max={4} step={0.05} value={frequency} onChange={(e) => setFrequency(Number(e.target.value) || 0.75)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Octaves</span>
                  <input type="number" className="field tnum" min={1} max={8} value={octaves} onChange={(e) => setOctaves(Number(e.target.value) || 3)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Opacity</span>
                  <input type="number" className="field tnum" min={0} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value) || 0.35)} />
                </label>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Intensity ({intensity})</span>
                  <input type="range" min={5} max={255} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} />
                </label>
                <label className="option-field">
                  <span className="option-label">Grain scale (px)</span>
                  <input type="number" className="field tnum" min={1} max={20} value={grainScale} onChange={(e) => setGrainScale(Number(e.target.value) || 1)} />
                </label>
                <label className="check">
                  <input type="checkbox" checked={monochrome} onChange={(e) => setMonochrome(e.target.checked)} />
                  <span>Monochrome grain</span>
                </label>
              </div>
            )
          )}

          {mode === "background-generator" && style === "wallpaper" && (
            <label className="check">
              <input type="checkbox" checked={wallpaperNoise} onChange={(e) => setWallpaperNoise(e.target.checked)} />
              <span>Add subtle film grain</span>
            </label>
          )}

          {!isCssOnly && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">Width (px)</span>
                <input type="number" className="field tnum" min={64} max={16384} value={width} onChange={(e) => setWidth(Number(e.target.value) || 1920)} />
              </label>
              <label className="option-field">
                <span className="option-label">Height (px)</span>
                <input type="number" className="field tnum" min={64} max={16384} value={height} onChange={(e) => setHeight(Number(e.target.value) || 1080)} />
              </label>
            </div>
          )}

          <div className="pane__actions">
            {status === "running" ? (
              <button type="button" className="btn btn--quiet" onClick={cancel}>
                <Square size={14} /> Cancel
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={run}>
                <Sparkles size={15} /> {isCssOnly ? "Generate CSS" : "Generate PNG"}
              </button>
            )}
            <button type="button" className="btn btn--quiet btn--sm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied CSS" : "Copy CSS"}
            </button>
            {(mode === "css-pattern-generator" || mode === "css-noise-generator" || mode === "gradient-generator") && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={downloadCss}>
                <Download size={14} /> Download CSS
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Preview & CSS */}
        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">Live canvas</span>
              <strong>{isCssOnly ? "Pure CSS preview" : `${width} × ${height} px`}</strong>
            </div>
            {result?.files?.[0] && (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => download(0)}>
                <Download size={14} /> Download PNG
              </button>
            )}
          </div>

          {error && (
            <div className="output-error card">
              <strong>Render failed</strong>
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
              <img src={resultUrl} alt="Rendered wallpaper PNG" style={{ maxHeight: 200 }} />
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
