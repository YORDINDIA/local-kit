import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Check, Copy, Download, RotateCcw } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import {
  area, bytes as bytesTable, convert, convertTemperature, length, speed, volume, weight, type FactorTable,
} from "./helpers/units";
import { t as coreT } from "../../core/i18n";

type Dimension = "length" | "weight" | "temperature" | "speed" | "area" | "volume" | "bytes";

const DIMENSIONS: Array<{ id: Dimension; label: string; kind: string; defaultFrom: string; defaultTo: string }> = [
  { id: "length", label: "tool.units.length", kind: "length-converter", defaultFrom: "m", defaultTo: "ft" },
  { id: "weight", label: "tool.units.weight", kind: "weight-converter", defaultFrom: "kg", defaultTo: "lb" },
  { id: "temperature", label: "tool.units.temperature", kind: "temperature-converter", defaultFrom: "c", defaultTo: "f" },
  { id: "speed", label: "tool.units.speed", kind: "speed-converter", defaultFrom: "km/h", defaultTo: "mph" },
  { id: "area", label: "tool.units.area", kind: "area-converter", defaultFrom: "m²", defaultTo: "ft²" },
  { id: "volume", label: "tool.units.volume", kind: "volume-converter", defaultFrom: "l", defaultTo: "gallon" },
  { id: "bytes", label: "tool.units.data", kind: "bytes-converter", defaultFrom: "MB", defaultTo: "MiB" },
];

const TABLES: Record<Exclude<Dimension, "temperature">, FactorTable> = {
  length,
  weight,
  speed,
  area,
  volume,
  bytes: bytesTable,
};

const TEMP_UNITS = [
  { value: "c", label: "tool.units.celsius" },
  { value: "f", label: "tool.units.fahrenheit" },
  { value: "k", label: "tool.units.kelvin" },
  { value: "r", label: "tool.units.rankine" },
];

function dimensionForSpec(specId: string, kind?: unknown): Dimension {
  const k = String(kind ?? specId);
  if (k.includes("weight")) return "weight";
  if (k.includes("temperature")) return "temperature";
  if (k.includes("speed")) return "speed";
  if (k.includes("area")) return "area";
  if (k.includes("volume")) return "volume";
  if (k.includes("bytes")) return "bytes";
  return "length";
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e9 || abs < 1e-5) return n.toPrecision(7);
  return String(Math.round(n * 1e8) / 1e8);
}

function UnitConverterSurface({ spec, input, error, setInput, run, copy, t: translate, locale }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const [dimension, setDimension] = useState<Dimension>(() => dimensionForSpec(spec.id, spec.preset?.kind));
  const meta = DIMENSIONS.find((d) => d.id === dimension) ?? DIMENSIONS[0];
  const [value, setValue] = useState<number>(() => Number(input.options?.value ?? (dimension === "temperature" ? 20 : 1)));
  const [from, setFrom] = useState<string>(() => String(input.options?.from ?? meta.defaultFrom));
  const [to, setTo] = useState<string>(() => String(input.options?.to ?? meta.defaultTo));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const nextDim = dimensionForSpec(spec.id, spec.preset?.kind);
    const nextMeta = DIMENSIONS.find((d) => d.id === nextDim) ?? DIMENSIONS[0];
    setDimension(nextDim);
    setFrom(String(spec.options?.find((o) => o.key === "from")?.default ?? nextMeta.defaultFrom));
    setTo(String(spec.options?.find((o) => o.key === "to")?.default ?? nextMeta.defaultTo));
    setValue(Number(spec.options?.find((o) => o.key === "value")?.default ?? (nextDim === "temperature" ? 0 : 1)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  const unitList = useMemo(() => {
    if (dimension === "temperature") return TEMP_UNITS;
    const keys = Object.keys(TABLES[dimension]);
    return keys.map((u) => ({ value: u, label: u }));
  }, [dimension]);

  useEffect(() => {
    const valid = new Set(unitList.map((u) => u.value));
    if (!valid.has(from)) setFrom(meta.defaultFrom);
    if (!valid.has(to)) setTo(meta.defaultTo);
  }, [dimension, unitList, from, to, meta]);

  useEffect(() => {
    setInput({
      options: {
        ...(input.options ?? {}),
        kind: meta.kind,
        dimension: dimension === "bytes" ? "data" : dimension,
        value,
        from,
        to,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dimension, value, from, to, meta.kind]);

  const converted = useMemo(() => {
    try {
      if (dimension === "temperature") return convertTemperature(value, from, to);
      return convert(value, from, to, TABLES[dimension]);
    } catch {
      return NaN;
    }
  }, [dimension, value, from, to]);

  const allEquivalents = useMemo(() => {
    return unitList.map((u) => {
      let val = NaN;
      try {
        val = dimension === "temperature" ? convertTemperature(value, from, u.value) : convert(value, from, u.value, TABLES[dimension]);
      } catch {
        val = NaN;
      }
      return { unit: u.value, label: u.label, val, formatted: formatNumber(val) };
    });
  }, [dimension, value, from, unitList]);

  const unitLabel = (u: { label: string }) => (dimension === "temperature" ? t(u.label) : u.label);
  // Only English needs the dimension name in lowercase inside the sentence.
  const lowerDimension = !locale || locale === "en";

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const switchDimension = (next: Dimension) => {
    const m = DIMENSIONS.find((d) => d.id === next) ?? DIMENSIONS[0];
    setDimension(next);
    setFrom(m.defaultFrom);
    setTo(m.defaultTo);
  };

  const downloadText = () => {
    const url = URL.createObjectURL(new Blob([formatNumber(converted)], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.id}.txt`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const copyText = (key: string, text: string) => {
    copy(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <section className="feature-surface unit-converter" data-qa="feature-unit" aria-label={t("tool.units.sectionAria")}>
      <div className="generic-surface">
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">{t("tool.units.converter")}</span>
              <strong>{t("tool.units.dimensionUnits", { dimension: t(meta.label) })}</strong>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => setValue(1)}>
              <RotateCcw size={13} /> {t("action.reset")}
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {DIMENSIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`chip${dimension === d.id ? " is-active" : ""}`}
                onClick={() => switchDimension(d.id)}
              >
                {t(d.label)}
              </button>
            ))}
          </div>

          <label className="option-field">
            <span className="option-label">{t("tool.exif.value")}</span>
            <input
              type="number"
              className="field tnum"
              step="any"
              value={Number.isFinite(value) ? value : 0}
              onChange={(e) => setValue(Number(e.target.value))}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 8, alignItems: "end" }}>
            <label className="option-field">
              <span className="option-label">{t("tool.units.from")}</span>
              <select className="field" value={from} onChange={(e) => setFrom(e.target.value)}>
                {unitList.map((u) => <option key={u.value} value={u.value}>{unitLabel(u)}</option>)}
              </select>
            </label>

            <button type="button" className="icon-btn" aria-label={t("tool.units.swap")} title={t("tool.units.swap")} onClick={swap}>
              <ArrowLeftRight size={15} />
            </button>

            <label className="option-field">
              <span className="option-label">{t("tool.units.to")}</span>
              <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>
                {unitList.map((u) => <option key={u.value} value={u.value}>{unitLabel(u)}</option>)}
              </select>
            </label>
          </div>

          <div className="card" style={{ padding: 16, background: "var(--card-2)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <div className="micro">{formatNumber(value)} {from} =</div>
              <div className="tnum" style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em" }}>
                {formatNumber(converted)} <span style={{ fontSize: 15, color: "var(--ink-2)" }}>{to}</span>
              </div>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={downloadText}>
              <Download size={14} /> {t("action.download")}
            </button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => copyText("main", formatNumber(converted))}>
              {copiedKey === "main" ? <Check size={14} /> : <Copy size={14} />} {copiedKey === "main" ? t("tool.copied") : t("action.copy")}
            </button>
          </div>

          <div className="pane__actions" style={{ marginTop: "auto" }}>
            <button type="button" className="btn btn--primary" onClick={run}>{t("tool.calc.calculate")}</button>
          </div>

          {error && (
            <div className="output-error card">
              <strong>{t("tool.units.conversionError")}</strong>
              <p className="muted">{error}</p>
            </div>
          )}
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("tool.units.allEquivalents", { dimension: lowerDimension ? t(meta.label).toLowerCase() : t(meta.label) })}</span>
              <strong>{formatNumber(value)} {from}</strong>
            </div>
            <span className="chip tnum">{t("tool.units.unitCount", { count: allEquivalents.length })}</span>
          </div>

          <div className="preview preview--table card" style={{ maxHeight: 400 }}>
            <table>
              <thead>
                <tr>
                  <th>{t("tool.units.unit")}</th>
                  <th style={{ textAlign: "right" }}>{t("tool.exif.value")}</th>
                  <th style={{ width: 64 }} />
                </tr>
              </thead>
              <tbody>
                {allEquivalents.map((row) => (
                  <tr key={row.unit} style={{ background: row.unit === to ? "var(--accent-soft)" : undefined }}>
                    <td><strong>{unitLabel(row)}</strong></td>
                    <td className="tnum" style={{ textAlign: "right" }}>{row.formatted}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn btn--quiet btn--sm"
                        style={{ minHeight: 26, padding: "0 8px" }}
                        onClick={() => copyText(row.unit, row.formatted)}
                      >
                        {copiedKey === row.unit ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

(UnitConverterSurface as FeatureSurface).managesOptions = true;
export default UnitConverterSurface;
