import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Papa from "papaparse";
import {
  BarChart3, ClipboardPaste, Copy, Download, FileUp, Play, RotateCcw, Sparkles, Square,
} from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";

type TFn = NonNullable<FeatureSurfaceProps["t"]>;
const defaultT: TFn = (key, vars) => coreT(key, "en", vars);

export type ChartKind = "bar" | "line" | "histogram" | "scatter" | "pie";

const SAMPLE_CHART_CSV = `month,revenue,users,conversion
Jan,12400,410,3.2
Feb,15800,520,3.5
Mar,19200,680,3.9
Apr,17600,640,3.7
May,23100,820,4.2
Jun,26900,950,4.5
Jul,29400,1040,4.7
Aug,31800,1150,4.9`;

const PALETTE = [
  "#ff5a1f", "#2e8f96", "#2f6bd8", "#23885a", "#d97706",
  "#8b5cf6", "#db2777", "#0891b2", "#65a30d", "#dc2626",
];

function parseChartInput(text: string, delimiter: string, hasHeader: boolean): { headers: string[]; rows: Record<string, string>[] } {
  const trimmed = text.trim();
  if (!trimmed) return { headers: [], rows: [] };
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const objRows = arr.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object" && !Array.isArray(r)));
      const headers = Array.from(new Set(objRows.flatMap((r) => Object.keys(r))));
      const rows = objRows.map((r) => Object.fromEntries(headers.map((h) => [h, r[h] === undefined || r[h] === null ? "" : String(r[h])])));
      return { headers, rows };
    } catch { /* fall through to CSV parse */ }
  }
  const delim = delimiter === "auto" ? "" : delimiter === "tab" ? "\t" : delimiter;
  if (!hasHeader) {
    const res = Papa.parse<string[]>(trimmed, { header: false, delimiter: delim, skipEmptyLines: "greedy" });
    const cols = Math.max(0, ...res.data.map((r) => r.length));
    const headers = Array.from({ length: cols }, (_, i) => `Column ${i + 1}`);
    const rows = res.data.map((r) => Object.fromEntries(headers.map((h, i) => [h, String(r[i] ?? "")])));
    return { headers, rows };
  }
  const res = Papa.parse<Record<string, string>>(trimmed, {
    header: true,
    delimiter: delim,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const headers = (res.meta.fields ?? []).filter((h) => h !== "");
  const rows = res.data.map((r) => Object.fromEntries(headers.map((h) => [h, String(r[h] ?? "")])));
  return { headers, rows };
}

export function InteractiveChartPanel({
  headers,
  rows,
  chartType,
  xCol,
  yCol,
  title,
  onChartTypeChange,
  onXChange,
  onYChange,
  onTitleChange,
  fileBase,
  t: translate,
}: {
  fileBase: string;
  t?: TFn;
  headers: string[];
  rows: Record<string, string>[];
  chartType: ChartKind;
  xCol: string;
  yCol: string;
  title: string;
  onChartTypeChange: (t: ChartKind) => void;
  onXChange: (col: string) => void;
  onYChange: (col: string) => void;
  onTitleChange: (title: string) => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const t = translate ?? defaultT;

  const numericCols = useMemo(() => headers.filter((h) => rows.some((r) => r[h]?.trim() !== "" && Number.isFinite(Number(r[h])))), [headers, rows]);
  const activeX = headers.includes(xCol) ? xCol : (headers[0] ?? "");
  const activeY = headers.includes(yCol) ? yCol : (numericCols[0] ?? headers[1] ?? headers[0] ?? "");

  const points = useMemo(() => {
    if (!activeY) return [];
    return rows.slice(0, 60).map((r, i) => ({
      label: activeX ? (r[activeX] || `#${i + 1}`) : `#${i + 1}`,
      value: Number(r[activeY]) || 0,
    }));
  }, [rows, activeX, activeY]);

  const summary = useMemo(() => {
    if (!points.length) return null;
    const vals = points.map((p) => p.value);
    const sum = vals.reduce((a, b) => a + b, 0);
    return {
      count: vals.length,
      min: Math.min(...vals),
      max: Math.max(...vals),
      avg: Math.round((sum / vals.length) * 100) / 100,
      sum: Math.round(sum * 100) / 100,
    };
  }, [points]);

  const width = 760;
  const height = 380;
  const padL = 56;
  const padR = 24;
  const padT = 32;
  const padB = 54;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const minVal = Math.min(0, ...points.map((p) => p.value));
  const span = maxVal - minVal || 1;
  const yOf = (v: number) => padT + innerH * (1 - (v - minVal) / span);

  const downloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const xml = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}.svg`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const downloadPng = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const xml = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#fcfbf8";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((png) => {
          if (!png) return;
          const pngUrl = URL.createObjectURL(png);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = `${fileBase}.png`;
          document.body.append(a);
          a.click();
          window.setTimeout(() => { URL.revokeObjectURL(pngUrl); a.remove(); }, 1000);
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <div className="pane__tabs" role="tablist" aria-label={t("tool.csv.chart.typeAria")} style={{ marginBottom: 0, flex: "1 1 320px" }}>
          {(["bar", "line", "histogram", "scatter", "pie"] as ChartKind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              role="tab"
              aria-selected={chartType === kind}
              className={chartType === kind ? "is-active" : ""}
              onClick={() => onChartTypeChange(kind)}
            >
              {t(`tool.csv.chart.${kind}`)}
            </button>
          ))}
        </div>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="micro">X</span>
          <select className="field" aria-label={t("tool.csv.chart.xAria")} value={activeX} onChange={(e) => onXChange(e.target.value)} style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}>
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </label>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="micro">Y</span>
          <select className="field" aria-label={t("tool.csv.chart.yAria")} value={activeY} onChange={(e) => onYChange(e.target.value)} style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}>
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </label>

        <input
          className="field"
          aria-label={t("tool.csv.chart.titleAria")}
          value={title}
          placeholder={t("tool.csv.chart.defaultTitle", { y: activeY || t("tool.csv.chart.valueWord"), x: activeX || t("tool.csv.chart.rowWord") })}
          onChange={(e) => onTitleChange(e.target.value)}
          style={{ width: 190, minHeight: 34, padding: "4px 10px", fontSize: 12 }}
        />
      </div>

      {summary && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          {[
            [t("tool.csv.chart.points"), summary.count],
            [t("tool.csv.stat.min"), summary.min],
            [t("tool.csv.stat.max"), summary.max],
            [t("tool.csv.chart.avg"), summary.avg],
            [t("tool.csv.chart.sum"), summary.sum],
          ].map(([k, v]) => (
            <span key={String(k)} className="chip tnum" style={{ minHeight: 28, fontSize: 11 }}>
              <span className="faint">{k}</span> <strong>{v}</strong>
            </span>
          ))}
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            <button type="button" className="btn btn--quiet btn--sm" onClick={downloadSvg} disabled={!points.length}>
              <Download size={13} /> SVG
            </button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={downloadPng} disabled={!points.length}>
              <Download size={13} /> PNG
            </button>
          </div>
        </div>
      )}

      {points.length === 0 ? (
        <div className="pane__placeholder card">
          <BarChart3 size={22} />
          <strong>{t("tool.csv.chart.emptyTitle")}</strong>
          <p className="muted">{t("tool.csv.chart.emptyBody")}</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 14, background: "var(--card)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <strong style={{ fontSize: 14 }}>{title || t("tool.csv.chart.defaultTitle", { y: activeY, x: activeX })}</strong>
            <span className="micro tnum" style={{ minHeight: 16 }}>
              {hoverIdx !== null && points[hoverIdx] ? `${points[hoverIdx].label}: ${points[hoverIdx].value}` : t("tool.csv.chart.hover")}
            </span>
          </div>
          <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title || t("tool.csv.chart.defaultTitle", { y: activeY, x: activeX })} style={{ width: "100%", height: "auto" }}>
            {chartType !== "pie" && (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const v = minVal + span * t;
                  const y = yOf(v);
                  return (
                    <g key={t}>
                      <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(128,128,128,0.18)" strokeDasharray="3 3" />
                      <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.65" fontFamily="monospace">
                        {Math.round(v * 100) / 100}
                      </text>
                    </g>
                  );
                })}
                <line x1={padL} y1={padT} x2={padL} y2={height - padB} stroke="rgba(128,128,128,0.4)" />
                <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="rgba(128,128,128,0.4)" />
              </>
            )}

            {chartType === "bar" && points.map((p, i) => {
              const step = innerW / Math.max(points.length, 1);
              const bw = Math.max(4, step * 0.68);
              const x = padL + i * step + (step - bw) / 2;
              const yZero = yOf(0);
              const yVal = yOf(p.value);
              const rectY = Math.min(yZero, yVal);
              const rectH = Math.max(2, Math.abs(yZero - yVal));
              return (
                <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
                  <rect x={x} y={rectY} width={bw} height={rectH} rx={4} fill={PALETTE[i % PALETTE.length]} opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45} />
                  {points.length <= 18 && (
                    <text x={x + bw / 2} y={height - padB + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.75">
                      {p.label.slice(0, 10)}
                    </text>
                  )}
                </g>
              );
            })}

            {chartType === "line" && (
              <>
                <polyline
                  fill="none"
                  stroke="#ff5a1f"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  points={points.map((p, i) => `${padL + (points.length === 1 ? innerW / 2 : (i * innerW) / (points.length - 1))},${yOf(p.value)}`).join(" ")}
                />
                {points.map((p, i) => {
                  const cx = padL + (points.length === 1 ? innerW / 2 : (i * innerW) / (points.length - 1));
                  const cy = yOf(p.value);
                  return (
                    <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
                      <circle cx={cx} cy={cy} r={hoverIdx === i ? 6 : 4} fill="#ff5a1f" stroke="#fcfbf8" strokeWidth={1.5} />
                      {points.length <= 18 && (
                        <text x={cx} y={height - padB + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.75">
                          {p.label.slice(0, 10)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </>
            )}

            {chartType === "scatter" && points.map((p, i) => {
              const cx = padL + ((i + 0.5) * innerW) / Math.max(points.length, 1);
              const cy = yOf(p.value);
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={hoverIdx === i ? 8 : 5.5}
                  fill={PALETTE[i % PALETTE.length]}
                  opacity={hoverIdx === null || hoverIdx === i ? 0.9 : 0.45}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              );
            })}

            {chartType === "histogram" && (() => {
              const bins = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(points.length))));
              const counts = Array<number>(bins).fill(0);
              points.forEach((p) => {
                const idx = Math.min(bins - 1, Math.max(0, Math.floor(((p.value - minVal) / span) * bins)));
                counts[idx]++;
              });
              const peak = Math.max(1, ...counts);
              const bw = innerW / bins;
              return counts.map((c, i) => {
                const h = (c / peak) * innerH;
                const lo = Math.round((minVal + (i / bins) * span) * 10) / 10;
                return (
                  <g key={i}>
                    <rect x={padL + i * bw + 2} y={padT + innerH - h} width={Math.max(4, bw - 4)} height={Math.max(2, h)} rx={3} fill="#2e8f96" opacity="0.88" />
                    <text x={padL + i * bw + bw / 2} y={height - padB + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.75">
                      {lo}
                    </text>
                  </g>
                );
              });
            })()}

            {chartType === "pie" && (() => {
              const total = points.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
              let angle = -Math.PI / 2;
              const cx = width / 2 - 70;
              const cy = height / 2;
              const r = Math.min(innerW, innerH) / 2 - 8;
              return (
                <>
                  {points.slice(0, 12).map((p, i) => {
                    const a = (Math.max(0, p.value) / total) * Math.PI * 2;
                    const x1 = cx + r * Math.cos(angle);
                    const y1 = cy + r * Math.sin(angle);
                    angle += a;
                    const x2 = cx + r * Math.cos(angle);
                    const y2 = cy + r * Math.sin(angle);
                    const d = a >= Math.PI * 1.999
                      ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
                      : `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
                    return (
                      <path
                        key={i}
                        d={d}
                        fill={PALETTE[i % PALETTE.length]}
                        stroke="#fcfbf8"
                        strokeWidth={1.5}
                        opacity={hoverIdx === null || hoverIdx === i ? 0.94 : 0.55}
                        onMouseEnter={() => setHoverIdx(i)}
                        onMouseLeave={() => setHoverIdx(null)}
                      />
                    );
                  })}
                  {points.slice(0, 10).map((p, i) => (
                    <g key={`leg-${i}`} transform={`translate(${cx + r + 28}, ${48 + i * 24})`}>
                      <rect width={12} height={12} rx={3} fill={PALETTE[i % PALETTE.length]} />
                      <text x={18} y={10} fontSize="11" fill="currentColor">
                        {p.label.slice(0, 14)} ({Math.round((Math.max(0, p.value) / total) * 100)}%)
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>
      )}
    </div>
  );
}

function CsvChartSurface(props: FeatureSurfaceProps) {
  const { t: translate } = props;
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const text = props.input.text ?? "";
  const chartType = (String(opts.chart ?? "bar") as ChartKind) || "bar";
  const delimiter = String(opts.delimiter ?? "auto");
  const hasHeader = opts.hasHeader !== false;
  const xCol = String(opts.x ?? "");
  const yCol = String(opts.y ?? "");
  const title = String(opts.title ?? "");
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const setOpt = (patch: Record<string, unknown>) => props.setInput({ options: { ...opts, ...patch } });

  const parsed = useMemo(() => parseChartInput(text, delimiter, hasHeader), [text, delimiter, hasHeader]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    props.setInput({ text: await file.text() });
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) props.setInput({ text: clip });
    } catch {
      window.dispatchEvent(new Event("lk:paste"));
    }
  };

  return (
    <section className="feature-surface dsh-feature-surface dsh-feature-chart" data-qa="feature-chart" aria-label={t("tool.csvchart.studioTitle")}>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.json,.txt"
        className="sr-only"
        onChange={(e: ChangeEvent<HTMLInputElement>) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }}
        aria-label={t("tool.csv.chart.openAria")}
      />

      <div className="dsh-feature-toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
          <Play size={14} /> {t("action.run")}
        </button>
        {props.status === "running" && (
          <button type="button" className="btn btn--quiet btn--sm" onClick={props.cancel}>
            <Square size={13} /> {t("action.cancel")}
          </button>
        )}
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.setInput({ text: SAMPLE_CHART_CSV })}>
          <Sparkles size={14} /> {t("image.compress.sample")}
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
          <FileUp size={14} /> {t("tool.csv.openFile")}
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => void handlePaste()}>
          <ClipboardPaste size={14} /> {t("action.paste")}
        </button>
        {text && (
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.setInput({ text: "" })}>
            <RotateCcw size={14} /> {t("action.clear")}
          </button>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.copy()} disabled={!props.result}>
            <Copy size={14} /> {t("action.copy")} SVG
          </button>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.download()} disabled={!props.result}>
            <Download size={14} /> {t("action.download")}
          </button>
        </div>
      </div>

      {props.error && (
        <div className="output-error card" role="alert">
          <strong>{t("tool.csv.chart.errorTitle")}</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}

      <div className="generic-surface">
        <div
          className="pane"
          style={{ minHeight: 360, borderColor: dragOver ? "var(--local)" : undefined }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <div className="pane__head" style={{ marginBottom: 10 }}>
            <div><span className="micro">{t("tool.csv.chart.data")}</span><strong>CSV / TSV / JSON</strong></div>
            <span className="micro tnum">{t("tool.csv.chart.rowsCols", { rows: parsed.rows.length, cols: parsed.headers.length })}</span>
          </div>
          <textarea
            className="field tool-textarea"
            aria-label={t("tool.csv.chart.inputAria")}
            value={text}
            onChange={(e) => props.setInput({ text: e.target.value })}
            placeholder={t("tool.csv.chart.inputPlaceholder")}
            spellCheck={false}
            rows={12}
          />
        </div>

        <div className="pane pane--output" style={{ minHeight: 360 }}>
          <InteractiveChartPanel
            fileBase="csv-chart"
            t={t}
            headers={parsed.headers}
            rows={parsed.rows}
            chartType={chartType}
            xCol={xCol}
            yCol={yCol}
            title={title}
            onChartTypeChange={(t) => setOpt({ chart: t })}
            onXChange={(col) => setOpt({ x: col })}
            onYChange={(col) => setOpt({ y: col })}
            onTitleChange={(t) => setOpt({ title: t })}
          />
        </div>
      </div>
    </section>
  );
}

(CsvChartSurface as FeatureSurface).managesOptions = true;
registerSurface("csv-chart", CsvChartSurface, { managesOptions: true });
export default CsvChartSurface;
