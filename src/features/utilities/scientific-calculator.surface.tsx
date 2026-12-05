import { useEffect, useState } from "react";
import { Calculator, Check, Copy, Download, RotateCcw } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";

const SCI_OPS = [
  "sin", "cos", "tan", "asin", "acos", "atan",
  "sqrt", "cbrt", "ln", "log10", "log2", "exp",
  "abs", "floor", "ceil", "round", "power", "reciprocal",
  "sinh", "cosh", "tanh",
] as const;

function buildInitialOptions(spec: FeatureSurfaceProps["spec"]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(spec.preset ?? {}) };
  for (const opt of spec.options ?? []) {
    out[opt.key] = opt.default ?? (opt.type === "boolean" ? false : "");
  }
  return out;
}

function ScientificCalculatorSurface({ spec, input, result, status, error, setInput, run, copy, download, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const mode = String(spec.preset?.mode ?? input.options?.mode ?? "scientific-calculator");
  const isSci = mode === "scientific-calculator";
  const [fields, setFields] = useState<Record<string, unknown>>(() => buildInitialOptions(spec));
  const [history, setHistory] = useState<Array<{ expr: string; out: string }>>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const initial = buildInitialOptions(spec);
    setFields(initial);
    setInput({ options: initial });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  const updateField = (key: string, val: unknown) => {
    const next = { ...fields, mode, [key]: val };
    setFields(next);
    setInput({ options: next });
  };

  useEffect(() => {
    if (!result?.json || !isSci) return;
    const j = result.json as Record<string, unknown>;
    if (j.operation !== undefined && j.result !== undefined) {
      const expr = j.operation === "power" ? `${j.x}^${j.y}` : `${j.operation}(${j.x})`;
      const out = String(j.result);
      setHistory((h) => [{ expr, out }, ...h.filter((item) => item.expr !== expr || item.out !== out)].slice(0, 10));
    }
  }, [result, isSci]);

  const handleCopy = () => {
    const text = result?.text ?? "";
    if (!text) return;
    copy(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const resetFields = () => {
    const initial = buildInitialOptions(spec);
    setFields(initial);
    setInput({ options: initial });
  };

  const visibleSpecs = (spec.options ?? []).filter(
    (opt) => !opt.showWhen || String(fields[opt.showWhen.key]) === String(opt.showWhen.equals),
  );

  const jsonEntries = result?.json && typeof result.json === "object" && !Array.isArray(result.json)
    ? Object.entries(result.json as Record<string, unknown>)
    : [];

  return (
    <section className="feature-surface scientific-calculator" data-qa="feature-calc" aria-label={t("tool.calc.sectionAria")}>
      <div className="generic-surface">
        <div className="pane pane--input" style={{ gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div>
              <span className="micro">{isSci ? t("tool.calc.scientific") : t("tool.calc.mathTool")}</span>
              <strong>{spec.name}</strong>
            </div>
            <button type="button" className="btn btn--quiet btn--sm" onClick={resetFields}>
              <RotateCcw size={13} /> {t("action.reset")}
            </button>
          </div>

          {isSci ? (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">{t("tool.calc.xValue")}</span>
                  <input type="number" className="field tnum" step="any" value={Number(fields.x ?? 45)}
                    onChange={(e) => updateField("x", Number(e.target.value))} />
                </label>
                {String(fields.operation ?? "sin") === "power" ? (
                  <label className="option-field">
                    <span className="option-label">{t("tool.calc.exponentY")}</span>
                    <input type="number" className="field tnum" step="any" value={Number(fields.y ?? 2)}
                      onChange={(e) => updateField("y", Number(e.target.value))} />
                  </label>
                ) : (
                  <div className="option-field" style={{ justifyContent: "end" }}>
                    <label className="check" style={{ minHeight: 42 }}>
                      <input type="checkbox" checked={Boolean(fields.degrees ?? true)}
                        onChange={(e) => updateField("degrees", e.target.checked)} />
                      <span>{t("tool.calc.useDegrees")}</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="option-field">
                <span className="option-label">{t("tool.calc.keypad")}</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: 6 }}>
                  {SCI_OPS.map((op) => (
                    <button
                      key={op}
                      type="button"
                      className={`chip${String(fields.operation ?? "sin") === op ? " is-active" : ""}`}
                      style={{ justifyContent: "center" }}
                      onClick={() => updateField("operation", op)}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {visibleSpecs.map((opt) => (
                <label key={opt.key} className="option-field">
                  <span className="option-label">{opt.label}</span>
                  {opt.type === "select" ? (
                    <select className="field" value={String(fields[opt.key] ?? opt.default ?? "")}
                      onChange={(e) => updateField(opt.key, e.target.value)}>
                      {(opt.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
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
          )}

          <div className="pane__actions" style={{ marginTop: "auto" }}>
            <button type="button" className="btn btn--primary" disabled={status === "running"} onClick={run}>
              <Calculator size={15} /> {t("tool.calc.calculate")}
            </button>
          </div>
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">{t("tool.calc.result")}</span>
              <strong>{result ? t("tool.calc.computedLocally") : t("tool.calc.readyToCalculate")}</strong>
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
              <strong>{t("tool.calc.calculationError")}</strong>
              <p className="muted">{error}</p>
            </div>
          ) : result ? (
            <>
              {jsonEntries.length > 0 && (
                <dl className="metadata-grid" style={{ marginTop: 0 }}>
                  {jsonEntries.map(([k, v]) => (
                    <div key={k}>
                      <dt className="micro">{k.replace(/([A-Z])/g, " $1")}</dt>
                      <dd className="tnum" style={{ wordBreak: "break-word" }}>
                        {Array.isArray(v) ? v.join(", ") : typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "—")}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {result.text && (
                <pre className="preview preview--text" style={{ marginTop: 12 }}>
                  {result.text}
                </pre>
              )}
              {isSci && history.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <span className="micro">{t("tool.calc.recent")}</span>
                  <ul className="file-list" style={{ marginTop: 6 }}>
                    {history.map((h, i) => (
                      <li key={i}>
                        <span className="micro">{h.expr}</span>
                        <span className="tnum" style={{ marginLeft: "auto", fontWeight: 700 }}>{h.out}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div className="pane__placeholder">
              <span className="empty-glyph"><Calculator size={20} /></span>
              <strong>{t("tool.calc.setValues")}</strong>
              <p className="muted">{t("tool.calc.localNote")}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(ScientificCalculatorSurface as FeatureSurface).managesOptions = true;
export default ScientificCalculatorSurface;
