import { useEffect, useMemo, useState } from "react";
import { Calculator, Check, Copy, Download, RotateCcw } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";

function buildDefaults(spec: FeatureSurfaceProps["spec"]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(spec.preset ?? {}) };
  for (const opt of spec.options ?? []) {
    out[opt.key] = opt.default ?? (opt.type === "boolean" ? false : "");
  }
  return out;
}

function CompoundInterestSurface({ spec, input, result, status, error, setInput, run, copy, download, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const mode = String(spec.preset?.mode ?? input.options?.mode ?? "compound-interest");
  const [fields, setFields] = useState<Record<string, unknown>>(() => buildDefaults(spec));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const initial = buildDefaults(spec);
    setFields(initial);
    setInput({ options: initial });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  const updateField = (key: string, val: unknown) => {
    const next = { ...fields, mode, [key]: val };
    setFields(next);
    setInput({ options: next });
  };

  const resetFields = () => {
    const initial = buildDefaults(spec);
    setFields(initial);
    setInput({ options: initial });
  };

  // Live year-by-year growth schedule for compound-interest & sip-calculator
  const scheduleRows = useMemo(() => {
    if (mode === "compound-interest") {
      const p = Number(fields.principal ?? 1000);
      const r = Number(fields.rate ?? 5) / 100;
      const years = Math.min(50, Math.max(1, Math.round(Number(fields.years ?? 10))));
      const n = Math.max(1, Number(fields.compounds ?? 12));
      const c = Number(fields.contribution ?? 0);
      const rows: Array<{ year: number; invested: number; balance: number; interest: number }> = [];
      let balance = p;
      let invested = p;
      for (let y = 1; y <= years; y += 1) {
        for (let k = 0; k < n; k += 1) {
          balance = balance * (1 + r / n) + c;
          invested += c;
        }
        rows.push({
          year: y,
          invested: Math.round(invested * 100) / 100,
          balance: Math.round(balance * 100) / 100,
          interest: Math.round((balance - invested) * 100) / 100,
        });
      }
      return rows;
    }
    if (mode === "sip-calculator") {
      const m = Number(fields.monthly ?? 500);
      const r = Number(fields.rate ?? 12) / 100 / 12;
      const years = Math.min(50, Math.max(1, Math.round(Number(fields.years ?? 10))));
      const rows: Array<{ year: number; invested: number; balance: number; interest: number }> = [];
      let balance = 0;
      let invested = 0;
      for (let y = 1; y <= years; y += 1) {
        for (let k = 0; k < 12; k += 1) {
          balance = (balance + m) * (1 + r);
          invested += m;
        }
        rows.push({
          year: y,
          invested: Math.round(invested * 100) / 100,
          balance: Math.round(balance * 100) / 100,
          interest: Math.round((balance - invested) * 100) / 100,
        });
      }
      return rows;
    }
    return [];
  }, [mode, fields]);

  const jsonEntries = result?.json && typeof result.json === "object" && !Array.isArray(result.json)
    ? Object.entries(result.json as Record<string, unknown>)
    : [];

  const handleCopy = () => {
    const text = result?.text ?? "";
    if (!text) return;
    copy(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="feature-surface finance-calculator" aria-label={t("tool.compound.sectionAria")}>
      <div className="generic-surface">
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">{t("tool.compound.calculator")}</span>
              <strong>{spec.name}</strong>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={resetFields}>
              <RotateCcw size={13} /> {t("action.reset")}
            </button>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {(spec.options ?? []).map((opt) => (
              <label key={opt.key} className="option-field">
                <span className="option-label">{opt.label}</span>
                {opt.type === "select" ? (
                  <select className="field" value={String(fields[opt.key] ?? opt.default ?? "")}
                    onChange={(e) => updateField(opt.key, e.target.value)}>
                    {(opt.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : opt.type === "textarea" ? (
                  <textarea className="field" rows={4} value={String(fields[opt.key] ?? "")}
                    onChange={(e) => updateField(opt.key, e.target.value)} />
                ) : opt.type === "boolean" ? (
                  <input type="checkbox" checked={Boolean(fields[opt.key])} onChange={(e) => updateField(opt.key, e.target.checked)} />
                ) : (
                  <input
                    type={opt.type === "number" ? "number" : "text"}
                    className="field tnum"
                    min={opt.min}
                    max={opt.max}
                    step={opt.step ?? "any"}
                    value={String(fields[opt.key] ?? "")}
                    placeholder={opt.placeholder}
                    onChange={(e) => updateField(opt.key, opt.type === "number" ? Number(e.target.value) : e.target.value)}
                  />
                )}
              </label>
            ))}
          </div>

          <div className="pane__actions" style={{ marginTop: "auto" }}>
            <button type="button" className="btn btn--primary" disabled={status === "running"} onClick={run}>
              <Calculator size={15} /> {t("tool.calc.calculate")}
            </button>
          </div>
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("tool.compound.breakdown")}</span>
              <strong>{result ? t("tool.compound.ready") : t("tool.compound.liveProjection")}</strong>
            </div>
            {result?.text && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("tool.copied") : t("action.copy")}
              </button>
            )}
            {result?.text && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => download()}>
                <Download size={14} /> {t("action.download")}
              </button>
            )}
          </div>

          {error ? (
            <div className="output-error card">
              <strong>{t("tool.compound.inputError")}</strong>
              <p className="muted">{error}</p>
            </div>
          ) : (
            <>
              {jsonEntries.length > 0 && (
                <dl className="metadata-grid" style={{ marginTop: 0 }}>
                  {jsonEntries.map(([k, v]) => (
                    <div key={k}>
                      <dt className="micro">{k.replace(/([A-Z])/g, " $1")}</dt>
                      <dd className="tnum" style={{ wordBreak: "break-word" }}>
                        {Array.isArray(v)
                          ? t("tool.compound.itemCount", { count: v.length })
                          : typeof v === "object" && v !== null
                            ? JSON.stringify(v)
                            : String(v ?? "—")}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {scheduleRows.length > 0 && (
                <div className="preview preview--table card" style={{ marginTop: 12, maxHeight: 280 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>{t("tool.compound.year")}</th>
                        <th style={{ textAlign: "right" }}>{t("tool.compound.invested")}</th>
                        <th style={{ textAlign: "right" }}>{t("tool.compound.interest")}</th>
                        <th style={{ textAlign: "right" }}>{t("tool.compound.balance")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleRows.map((row) => (
                        <tr key={row.year}>
                          <td className="tnum">{t("tool.compound.yearRow", { year: row.year })}</td>
                          <td className="tnum" style={{ textAlign: "right" }}>{row.invested.toLocaleString()}</td>
                          <td className="tnum" style={{ textAlign: "right" }}>{row.interest.toLocaleString()}</td>
                          <td className="tnum" style={{ textAlign: "right", fontWeight: 700 }}>{row.balance.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {result?.text && (
                <pre className="preview preview--text" style={{ marginTop: 12, maxHeight: 160 }}>
                  {result.text}
                </pre>
              )}

              {!result && scheduleRows.length === 0 && (
                <div className="pane__placeholder">
                  <span className="empty-glyph"><Calculator size={20} /></span>
                  <strong>{t("tool.compound.clickCalculate")}</strong>
                  <p className="muted">{t("tool.compound.placeholderBody")}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

(CompoundInterestSurface as FeatureSurface).managesOptions = true;
export default CompoundInterestSurface;
