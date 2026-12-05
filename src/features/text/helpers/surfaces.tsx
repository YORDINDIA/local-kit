// Shared React surfaces and reusable studio helpers. This .tsx file is excluded from the impl manifest.
import DOMPurify from "dompurify";
import { Play, Square, Copy, Download } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../../core/ui-contract";
import { t as coreT } from "../../../core/i18n";

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

function resolveT(translate?: TranslateFn): TranslateFn {
  return translate ?? ((key, vars) => coreT(key, "en", vars));
}

// Chart options: keys are translated at render time; values are passed to the tool unchanged.
const CHART_TYPES = [
  { value: "bar", key: "tool.chart.bar" },
  { value: "line", key: "tool.chart.line" },
  { value: "histogram", key: "tool.chart.histogram" },
  { value: "scatter", key: "tool.chart.scatter" },
  { value: "pie", key: "tool.chart.pie" },
];

export function Toolbar(props: FeatureSurfaceProps) {
  const t = resolveT(props.t);
  return (
    <div className="dsh-feature-toolbar">
      <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
        <Play size={14} /> {t("action.run")}
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={props.cancel} disabled={props.status !== "running"}>
        <Square size={13} /> {t("action.cancel")}
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.copy()} disabled={!props.result}>
        <Copy size={14} /> {t("action.copy")}
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.download()} disabled={!props.result}>
        <Download size={14} /> {t("action.download")}
      </button>
      {props.status === "running" && (
        <div className="workspace-progress" style={{ width: "100%" }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(props.progress, 8)}%` }} />
          </div>
        </div>
      )}
      {props.error && (
        <div className="output-error card" role="alert" style={{ width: "100%" }}>
          <strong>{t("tool.text.couldNotRun")}</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}
    </div>
  );
}

export function Output(props: FeatureSurfaceProps) {
  const t = resolveT(props.t);
  if (!props.result) {
    return (
      <div className="pane__placeholder">
        <strong className="muted">{t("tool.text.noResult")}</strong>
        <p className="muted">{t("tool.text.addInputHint")}</p>
      </div>
    );
  }
  if (props.result.html) {
    return (
      <div
        className="dsh-feature-html"
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(props.result.html) }}
      />
    );
  }
  return (
    <pre className="dsh-feature-text">
      {props.result.text ?? JSON.stringify(props.result.json, null, 2) ?? ""}
    </pre>
  );
}

export const BasicSurface: FeatureSurface = (props) => (
  <div className="dsh-feature-surface">
    <Toolbar {...props} />
    <Output {...props} />
  </div>
);

export const DiffSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  const second = typeof props.input.options?.second === "string" ? props.input.options.second : "";
  return (
    <div className="dsh-feature-surface dsh-feature-diff">
      <Toolbar {...props} />
      <label className="option-field">
        <span className="option-label">{t("tool.text.comparisonText")}</span>
        <textarea
          className="field tool-textarea"
          value={second}
          onChange={(event) => props.setInput({ options: { ...props.input.options, second: event.target.value } })}
          rows={6}
        />
      </label>
      {props.result?.metadata && (
        <p className="micro tnum">
          {t("tool.text.diffMetadata", { added: String(props.result.metadata.added ?? 0), removed: String(props.result.metadata.removed ?? 0) })}
        </p>
      )}
      <Output {...props} />
    </div>
  );
};

export const JsonStudioSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  const text = props.input.text ?? "";
  return (
    <div className="dsh-feature-surface dsh-feature-json">
      <Toolbar {...props} />
      <textarea
        className="field tool-textarea"
        aria-label={t("tool.text.jsonInput")}
        value={text}
        onChange={(event) => props.setInput({ text: event.target.value })}
        rows={10}
      />
      <Output {...props} />
    </div>
  );
};

export const CsvStudioSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  const headers = Array.isArray((props.result?.json as { headers?: unknown } | undefined)?.headers)
    ? (props.result!.json as { headers: string[] }).headers : [];
  const rows = Array.isArray((props.result?.json as { rows?: unknown } | undefined)?.rows)
    ? (props.result!.json as { rows: Record<string, string>[] }).rows : [];
  const query = typeof props.input.options?.query === "string" ? props.input.options.query : "";
  const filtered = query ? rows.filter((row) => Object.values(row).some((value) => String(value).toLowerCase().includes(query.toLowerCase()))) : rows;
  return (
    <div className="dsh-feature-surface dsh-feature-csv">
      <Toolbar {...props} />
      <label className="option-field">
        <span className="option-label">{t("tool.text.filterRows")}</span>
        <input
          className="field"
          value={query}
          onChange={(event) => props.setInput({ options: { ...props.input.options, query: event.target.value } })}
        />
      </label>
      <p className="micro tnum">{t("tool.text.rowsColumns", { rows: String(props.result?.metadata?.rows ?? rows.length), columns: String(props.result?.metadata?.columns ?? headers.length) })}</p>
      <div className="preview preview--table card">
        <table>
          <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
          <tbody>
            {filtered.slice(0, 200).map((row, index) => (
              <tr key={index}>{headers.map((header) => <td key={header}>{row[header] ?? ""}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <Output {...props} />
    </div>
  );
};

export const ChartSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  return (
    <div className="dsh-feature-surface dsh-feature-chart">
      <Toolbar {...props} />
      <label className="option-field">
        <span className="option-label">{t("tool.text.chartType")}</span>
        <select
          className="field"
          value={typeof props.input.options?.chart === "string" ? props.input.options.chart : "bar"}
          onChange={(event) => props.setInput({ options: { ...props.input.options, chart: event.target.value } })}
        >
          {CHART_TYPES.map((type) => <option key={type.value} value={type.value}>{t(type.key)}</option>)}
        </select>
      </label>
      <Output {...props} />
    </div>
  );
};

export const RegexTesterSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  const pattern = typeof props.input.options?.pattern === "string" ? props.input.options.pattern : "";
  const flags = typeof props.input.options?.flags === "string" ? props.input.options.flags : "g";
  const matches = (props.result?.json as { matches?: Array<{ index: number; match: string; groups: string[] }> } | undefined)?.matches ?? [];
  return (
    <div className="dsh-feature-surface dsh-feature-regex">
      <Toolbar {...props} />
      <div className="dsh-feature-row">
        <label className="option-field" style={{ flex: 1 }}>
          <span className="option-label">{t("tool.text.pattern")}</span>
          <input className="field" value={pattern} onChange={(event) => props.setInput({ options: { ...props.input.options, pattern: event.target.value } })} />
        </label>
        <label className="option-field" style={{ width: 120 }}>
          <span className="option-label">{t("tool.text.flags")}</span>
          <input className="field" value={flags} onChange={(event) => props.setInput({ options: { ...props.input.options, flags: event.target.value } })} />
        </label>
      </div>
      <textarea className="field tool-textarea" aria-label={t("tool.text.testText")} value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={8} />
      <p className="micro tnum">{t("tool.text.matchCount", { count: matches.length })}</p>
      <ol>{matches.slice(0, 100).map((m, i) => <li key={i}>{m.index}: {m.match}{m.groups.length ? t("tool.text.groups", { groups: m.groups.join(", ") }) : ""}</li>)}</ol>
    </div>
  );
};

export const PlaygroundSurface: FeatureSurface = (props) => {
  const t = resolveT(props.t);
  return (
    <div className="dsh-feature-surface dsh-feature-playground">
      <Toolbar {...props} />
      <textarea className="field tool-textarea" aria-label={t("tool.playground.code")} value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={14} />
      {props.result?.html && (
        <iframe
          className="preview preview--frame"
          title={t("tool.text.sandboxPreview")}
          sandbox=""
          srcDoc={DOMPurify.sanitize(props.result.html)}
        />
      )}
      {props.result?.notice && <p className="output-notice">{props.result.notice}</p>}
    </div>
  );
};

export const MarkdownSurface: FeatureSurface = (props) => (
  <div className="dsh-feature-surface dsh-feature-markdown">
    <Toolbar {...props} />
    <textarea className="field tool-textarea" aria-label="Markdown" value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={16} />
    <Output {...props} />
  </div>
);
