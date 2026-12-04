// Shared React surfaces and reusable studio helpers. This .tsx file is excluded from the impl manifest.
import DOMPurify from "dompurify";
import { Play, Square, Copy, Download } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../../core/ui-contract";

export function Toolbar(props: FeatureSurfaceProps) {
  return (
    <div className="dsh-feature-toolbar">
      <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
        <Play size={14} /> Run
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={props.cancel} disabled={props.status !== "running"}>
        <Square size={13} /> Cancel
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.copy()} disabled={!props.result}>
        <Copy size={14} /> Copy
      </button>
      <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.download()} disabled={!props.result}>
        <Download size={14} /> Download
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
          <strong>Could not run</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}
    </div>
  );
}

export function Output(props: FeatureSurfaceProps) {
  if (!props.result) {
    return (
      <div className="pane__placeholder">
        <strong className="muted">No result yet</strong>
        <p className="muted">Add input and click Run to see the output.</p>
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
  const second = typeof props.input.options?.second === "string" ? props.input.options.second : "";
  return (
    <div className="dsh-feature-surface dsh-feature-diff">
      <Toolbar {...props} />
      <label className="option-field">
        <span className="option-label">Comparison text</span>
        <textarea
          className="field tool-textarea"
          value={second}
          onChange={(event) => props.setInput({ options: { ...props.input.options, second: event.target.value } })}
          rows={6}
        />
      </label>
      {props.result?.metadata && (
        <p className="micro tnum">
          +{String(props.result.metadata.added ?? 0)} additions · -{String(props.result.metadata.removed ?? 0)} deletions
        </p>
      )}
      <Output {...props} />
    </div>
  );
};

export const JsonStudioSurface: FeatureSurface = (props) => {
  const text = props.input.text ?? "";
  return (
    <div className="dsh-feature-surface dsh-feature-json">
      <Toolbar {...props} />
      <textarea
        className="field tool-textarea"
        aria-label="JSON input"
        value={text}
        onChange={(event) => props.setInput({ text: event.target.value })}
        rows={10}
      />
      <Output {...props} />
    </div>
  );
};

export const CsvStudioSurface: FeatureSurface = (props) => {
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
        <span className="option-label">Filter rows</span>
        <input
          className="field"
          value={query}
          onChange={(event) => props.setInput({ options: { ...props.input.options, query: event.target.value } })}
        />
      </label>
      <p className="micro tnum">{String(props.result?.metadata?.rows ?? rows.length)} rows, {String(props.result?.metadata?.columns ?? headers.length)} columns</p>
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

export const ChartSurface: FeatureSurface = (props) => (
  <div className="dsh-feature-surface dsh-feature-chart">
    <Toolbar {...props} />
    <label className="option-field">
      <span className="option-label">Chart type</span>
      <select
        className="field"
        value={typeof props.input.options?.chart === "string" ? props.input.options.chart : "bar"}
        onChange={(event) => props.setInput({ options: { ...props.input.options, chart: event.target.value } })}
      >
        {["bar", "line", "histogram", "scatter", "pie"].map((type) => <option key={type} value={type}>{type}</option>)}
      </select>
    </label>
    <Output {...props} />
  </div>
);

export const RegexTesterSurface: FeatureSurface = (props) => {
  const pattern = typeof props.input.options?.pattern === "string" ? props.input.options.pattern : "";
  const flags = typeof props.input.options?.flags === "string" ? props.input.options.flags : "g";
  const matches = (props.result?.json as { matches?: Array<{ index: number; match: string; groups: string[] }> } | undefined)?.matches ?? [];
  return (
    <div className="dsh-feature-surface dsh-feature-regex">
      <Toolbar {...props} />
      <div className="dsh-feature-row">
        <label className="option-field" style={{ flex: 1 }}>
          <span className="option-label">Pattern</span>
          <input className="field" value={pattern} onChange={(event) => props.setInput({ options: { ...props.input.options, pattern: event.target.value } })} />
        </label>
        <label className="option-field" style={{ width: 120 }}>
          <span className="option-label">Flags</span>
          <input className="field" value={flags} onChange={(event) => props.setInput({ options: { ...props.input.options, flags: event.target.value } })} />
        </label>
      </div>
      <textarea className="field tool-textarea" aria-label="Test text" value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={8} />
      <p className="micro tnum">{matches.length} matches</p>
      <ol>{matches.slice(0, 100).map((m, i) => <li key={i}>{m.index}: {m.match}{m.groups.length ? ` — groups: ${m.groups.join(", ")}` : ""}</li>)}</ol>
    </div>
  );
};

export const PlaygroundSurface: FeatureSurface = (props) => (
  <div className="dsh-feature-surface dsh-feature-playground">
    <Toolbar {...props} />
    <textarea className="field tool-textarea" aria-label="Code" value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={14} />
    {props.result?.html && (
      <iframe
        className="preview preview--frame"
        title="Sandbox preview"
        sandbox=""
        srcDoc={DOMPurify.sanitize(props.result.html)}
      />
    )}
    {props.result?.notice && <p className="output-notice">{props.result.notice}</p>}
  </div>
);

export const MarkdownSurface: FeatureSurface = (props) => (
  <div className="dsh-feature-surface dsh-feature-markdown">
    <Toolbar {...props} />
    <textarea className="field tool-textarea" aria-label="Markdown" value={props.input.text ?? ""} onChange={(event) => props.setInput({ text: event.target.value })} rows={16} />
    <Output {...props} />
  </div>
);
