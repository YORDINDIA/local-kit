import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import YAML from "yaml";
import {
  AlertCircle, ArrowLeftRight, Check, CheckCircle2, ChevronDown, ChevronRight,
  ClipboardPaste, Copy, Download, FileUp, Play, RotateCcw, Sparkles, Square,
} from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";
import {
  flatten, inferSchema, jsonDiff, jsonPath, jsonToTypeScript, parseJson, sortKeys, unflatten,
  type JsonDiffRow,
} from "./helpers/shared";

type JsonView =
  | "raw" | "tree" | "table" | "validate" | "minify" | "sort"
  | "schema" | "yaml" | "flatten" | "unflatten" | "escape" | "unescape"
  | "path" | "typescript" | "diff";

const VIEW_TABS: Array<{ id: JsonView; label: string }> = [
  { id: "raw", label: "Format" },
  { id: "tree", label: "Tree" },
  { id: "table", label: "Table" },
  { id: "validate", label: "Validate" },
  { id: "minify", label: "Minify" },
  { id: "sort", label: "Sort Keys" },
  { id: "yaml", label: "YAML ⇄ JSON" },
  { id: "schema", label: "Schema" },
  { id: "path", label: "JSONPath" },
  { id: "typescript", label: "TypeScript" },
  { id: "diff", label: "Diff" },
  { id: "flatten", label: "Flatten" },
  { id: "unflatten", label: "Unflatten" },
  { id: "escape", label: "Escape" },
  { id: "unescape", label: "Unescape" },
];

const SAMPLE_JSON = JSON.stringify({
  project: "local.kit",
  version: 2,
  private: true,
  features: ["offline", "zero-upload", "fast"],
  store: {
    books: [
      { title: "Clean Architecture", author: "R. Martin", price: 24.5, inStock: true },
      { title: "Designing Data Systems", author: "M. Kleppmann", price: 38.0, inStock: true },
      { title: "The Pragmatic Programmer", author: "D. Thomas", price: 32.0, inStock: false },
    ],
  },
  meta: { license: "MIT", locale: "en-US" },
}, null, 2);

const SAMPLE_DIFF_RIGHT = JSON.stringify({
  project: "local.kit",
  version: 3,
  private: true,
  features: ["offline", "zero-upload", "fast", "webcrypto"],
  store: {
    books: [
      { title: "Clean Architecture", author: "R. Martin", price: 24.5, inStock: true },
      { title: "Designing Data Systems", author: "M. Kleppmann", price: 42.0, inStock: true },
    ],
  },
  meta: { license: "MIT", theme: "warm" },
}, null, 2);

const SAMPLE_FLAT = JSON.stringify({
  "app.name": "local.kit",
  "app.port": 4173,
  "features.offline": true,
  "features.workers": true,
}, null, 2);

const SAMPLE_ESCAPED = JSON.stringify("Line 1\nLine 2 with \"quotes\" and \\backslash");

interface DocStats {
  bytes: number;
  depth: number;
  keys: number;
  objects: number;
  arrays: number;
  values: number;
}

function measureJson(value: unknown): DocStats {
  let depth = 0;
  let keys = 0;
  let objects = 0;
  let arrays = 0;
  let values = 0;
  const walk = (node: unknown, d: number) => {
    if (d > depth) depth = d;
    if (Array.isArray(node)) {
      arrays++;
      for (const item of node) walk(item, d + 1);
    } else if (node && typeof node === "object") {
      objects++;
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      for (const [, v] of entries) walk(v, d + 1);
    } else {
      values++;
    }
  };
  walk(value, 0);
  return { bytes: 0, depth, keys, objects, arrays, values };
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function JsonTreeNode({
  name,
  value,
  path,
  depth,
  expandSignal,
  onCopyPath,
}: {
  name?: string;
  value: unknown;
  path: string;
  depth: number;
  expandSignal: { open: boolean; version: number };
  onCopyPath: (path: string) => void;
}) {
  const isArray = Array.isArray(value);
  const isObject = Boolean(value && typeof value === "object" && !isArray);
  const isBranch = isArray || isObject;
  const [open, setOpen] = useState(depth < 2);

  useEffect(() => {
    if (expandSignal.version > 0) setOpen(expandSignal.open);
  }, [expandSignal]);

  if (!isBranch) {
    const typeColor =
      value === null ? "var(--ink-3)"
        : typeof value === "string" ? "var(--success-ink)"
          : typeof value === "number" ? "var(--info)"
            : "var(--accent-ink)";
    return (
      <div className="lk-tree-leaf" style={{ display: "flex", alignItems: "baseline", gap: 6, padding: "2px 6px", paddingLeft: depth * 16 + 20, fontFamily: "var(--font-mono)", fontSize: 12 }}>
        {name !== undefined && (
          <button
            type="button"
            className="link"
            style={{ color: "var(--ink)", fontWeight: 600 }}
            onClick={() => onCopyPath(path)}
            title={`Copy path ${path}`}
          >
            {JSON.stringify(name)}:
          </button>
        )}
        <span style={{ color: typeColor, wordBreak: "break-word" }}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);
  const summary = isArray ? `Array(${entries.length})` : `Object{${entries.length}}`;

  return (
    <div style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 6px", paddingLeft: depth * 16 }}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--ink)", fontWeight: 600 }}
        >
          {open ? <ChevronDown size={13} /> : <ChevronRight className="icon-flip" size={13} />}
          {name !== undefined ? <span>{JSON.stringify(name)}:</span> : <span>$</span>}
        </button>
        <button
          type="button"
          className="micro"
          onClick={() => onCopyPath(path)}
          title={`Copy path ${path}`}
          style={{ padding: "1px 6px", borderRadius: "var(--r-key)", background: "var(--card-2)" }}
        >
          {summary}
        </button>
      </div>
      {open && entries.map(([k, v]) => {
        const childPath = isArray ? `${path}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
        return (
          <JsonTreeNode
            key={k}
            name={isArray ? `[${k}]` : k}
            value={v}
            path={childPath}
            depth={depth + 1}
            expandSignal={expandSignal}
            onCopyPath={onCopyPath}
          />
        );
      })}
    </div>
  );
}

function JsonStudioSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const presetView = String(props.spec.preset?.view ?? "raw");
  const view = (String(opts.view ?? presetView) || "raw") as JsonView;
  const indentOpt = String(opts.indent ?? "2");
  const indentValue: number | string = indentOpt === "tab" ? "\t" : Number(indentOpt) || 2;
  const doSortKeys = Boolean(opts.sortKeys);
  const hasOpt = (key: string) => (props.spec.options ?? []).some((o) => o.key === key);
  const pathQuery = typeof opts.path === "string" ? opts.path : "$.store.books[*].title";
  const second = typeof opts.second === "string" ? opts.second : "";
  const yamlDir = String(opts.direction ?? "auto");
  const rootName = typeof opts.rootName === "string" && opts.rootName ? opts.rootName : "Root";

  const text = props.input.text ?? "";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandSignal, setExpandSignal] = useState({ open: true, version: 0 });
  const [dragOver, setDragOver] = useState(false);

  const setOpt = useCallback((patch: Record<string, unknown>) => {
    props.setInput({ options: { ...opts, ...patch } });
  }, [opts, props]);

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1500);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    props.setInput({ text: content });
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const loadSample = () => {
    if (view === "diff") {
      props.setInput({ text: SAMPLE_JSON, options: { ...opts, second: SAMPLE_DIFF_RIGHT } });
    } else if (view === "unflatten") {
      props.setInput({ text: SAMPLE_FLAT });
    } else if (view === "unescape") {
      props.setInput({ text: SAMPLE_ESCAPED });
    } else if (view === "escape") {
      props.setInput({ text: 'Hello "local.kit"\nLine 2\tTab' });
    } else if (view === "yaml") {
      props.setInput({ text: "name: local.kit\nprivate: true\ntags:\n  - browser\n  - fast\n" });
    } else if (view === "path") {
      props.setInput({ text: SAMPLE_JSON, options: { ...opts, path: "$.store.books[*].title" } });
    } else {
      props.setInput({ text: SAMPLE_JSON });
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) props.setInput({ text: clip });
    } catch {
      window.dispatchEvent(new Event("lk:paste"));
    }
  };

  const parsed = useMemo(() => {
    if (!text.trim()) return null;
    return parseJson(text);
  }, [text]);

  const stats = useMemo<DocStats | null>(() => {
    const bytes = new TextEncoder().encode(text).length;
    if (!text.trim()) return null;
    if (parsed && !parsed.error) {
      return { ...measureJson(parsed.value), bytes };
    }
    return { bytes, depth: 0, keys: 0, objects: 0, arrays: 0, values: 0 };
  }, [text, parsed]);

  const live = useMemo(() => {
    if (!text.trim()) {
      return { outputText: "", errorMsg: null as string | null, diffRows: [] as JsonDiffRow[], tableRows: [] as Record<string, unknown>[], tableHeaders: [] as string[], minifyStats: null as null | { before: number; after: number; saved: number } };
    }
    try {
      if (view === "escape") {
        return { outputText: JSON.stringify(text), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "unescape") {
        const val = JSON.parse(text);
        if (typeof val !== "string") throw new Error("Input must be a JSON string literal (wrapped in double quotes).");
        return { outputText: val, errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "yaml") {
        let out = "";
        if (yamlDir === "json-to-yaml" || (yamlDir === "auto" && /^[\s]*[\[{]/.test(text))) {
          if (parsed?.error) throw new Error(`Line ${parsed.error.line}, column ${parsed.error.column}: ${parsed.error.message}`);
          const val = doSortKeys ? sortKeys(parsed?.value) : parsed?.value;
          out = YAML.stringify(val);
        } else {
          const val = YAML.parse(text);
          if (val === undefined) throw new Error("YAML input is empty or invalid.");
          const normalized = doSortKeys ? sortKeys(val) : val;
          out = JSON.stringify(normalized, null, indentValue);
        }
        return { outputText: out, errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }

      if (parsed?.error) {
        const e = parsed.error;
        if (view === "validate") {
          return {
            outputText: JSON.stringify({ valid: false, error: e.message, line: e.line, column: e.column, bytes: new TextEncoder().encode(text).length }, null, 2),
            errorMsg: `Line ${e.line}, column ${e.column}: ${e.message}`,
            diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null,
          };
        }
        return {
          outputText: "",
          errorMsg: `Line ${e.line}, column ${e.column}: ${e.message}`,
          diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null,
        };
      }

      const rawVal = parsed?.value;
      const val = doSortKeys ? sortKeys(rawVal) : rawVal;

      if (view === "validate") {
        const report = { valid: true, bytes: new TextEncoder().encode(text).length };
        return { outputText: JSON.stringify(report, null, 2), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "minify") {
        const before = new TextEncoder().encode(JSON.stringify(val, null, 2)).length;
        const out = JSON.stringify(val);
        const after = new TextEncoder().encode(out).length;
        return {
          outputText: out,
          errorMsg: null,
          diffRows: [], tableRows: [], tableHeaders: [],
          minifyStats: { before, after, saved: Math.max(0, before - after) },
        };
      }
      if (view === "sort") {
        return { outputText: JSON.stringify(doSortKeys ? sortKeys(rawVal) : rawVal, null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "schema") {
        return { outputText: JSON.stringify(inferSchema(val), null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "flatten") {
        return { outputText: JSON.stringify(flatten(val), null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "unflatten") {
        if (!val || typeof val !== "object" || Array.isArray(val)) throw new Error("Unflatten needs a flat JSON object with dot-path keys.");
        return { outputText: JSON.stringify(unflatten(val as Record<string, unknown>), null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "path") {
        const matches = jsonPath(val, pathQuery || "$");
        return { outputText: JSON.stringify(matches, null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "typescript") {
        return { outputText: jsonToTypeScript(val, rootName), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "diff") {
        if (!second.trim()) return { outputText: "", errorMsg: "Enter comparison JSON in the second box to diff.", diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
        const rightParsed = parseJson(second);
        if (rightParsed.error) throw new Error(`Comparison JSON error at line ${rightParsed.error.line}, column ${rightParsed.error.column}: ${rightParsed.error.message}`);
        const rows = jsonDiff(val, rightParsed.value);
        const out = rows.map((r) => `${r.type.toUpperCase()} ${r.path}: ${r.type === "added" ? JSON.stringify(r.right) : r.type === "removed" ? JSON.stringify(r.left) : `${JSON.stringify(r.left)} -> ${JSON.stringify(r.right)}`}`).join("\n") || "Documents are identical.";
        return { outputText: out, errorMsg: null, diffRows: rows, tableRows: [], tableHeaders: [], minifyStats: null };
      }
      if (view === "table") {
        let tableRows: Record<string, unknown>[] = [];
        if (Array.isArray(val)) {
          tableRows = val.map((item, idx) => (item && typeof item === "object" && !Array.isArray(item) ? item as Record<string, unknown> : { index: idx, value: item }));
        } else if (val && typeof val === "object") {
          tableRows = Object.entries(val as Record<string, unknown>).map(([key, value]) => ({ key, type: value === null ? "null" : Array.isArray(value) ? "array" : typeof value, value: typeof value === "object" ? JSON.stringify(value) : String(value) }));
        } else {
          tableRows = [{ value: String(val) }];
        }
        const tableHeaders = Array.from(new Set(tableRows.flatMap((r) => Object.keys(r))));
        return { outputText: JSON.stringify(val, null, indentValue), errorMsg: null, diffRows: [], tableRows, tableHeaders, minifyStats: null };
      }
      return { outputText: JSON.stringify(val, null, indentValue), errorMsg: null, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
    } catch (err) {
      return { outputText: "", errorMsg: (err as Error).message, diffRows: [], tableRows: [], tableHeaders: [], minifyStats: null };
    }
  }, [text, view, parsed, doSortKeys, indentValue, pathQuery, second, yamlDir, rootName]);

  const displayedText = live.outputText || props.result?.text || (props.result?.json !== undefined ? JSON.stringify(props.result.json, null, 2) : "");

  const downloadOutput = () => {
    if (!displayedText) {
      props.download();
      return;
    }
    const ext = view === "typescript" || view === "diff" || view === "unescape" ? "txt" : view === "yaml" && /^[^[{]/.test(displayedText.trim()) ? "yaml" : "json";
    const blob = new Blob([displayedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${props.spec.id}.${ext}`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const syntaxBadge = useMemo(() => {
    if (!text.trim()) return { tone: "neutral", label: "Waiting for input" };
    if (view === "yaml" || view === "escape" || view === "unescape") {
      return live.errorMsg
        ? { tone: "error", label: live.errorMsg }
        : { tone: "ok", label: `Valid · ${formatBytes(stats?.bytes ?? 0)}` };
    }
    if (parsed?.error) {
      return { tone: "error", label: `Line ${parsed.error.line}, Col ${parsed.error.column}: ${parsed.error.message}` };
    }
    return { tone: "ok", label: `Valid JSON · ${formatBytes(stats?.bytes ?? 0)}` };
  }, [text, view, live.errorMsg, parsed, stats]);

  return (
    <section className="feature-surface dsh-feature-surface dsh-feature-json" aria-label="JSON Studio">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.yaml,.yml,.txt,application/json"
        className="sr-only"
        onChange={onFileChange}
        aria-label="Open JSON or YAML file"
      />

      {/* Primary toolbar: Run MUST remain first button in .dsh-feature-toolbar */}
      <div className="dsh-feature-toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
          <Play size={14} /> Run
        </button>
        {props.status === "running" && (
          <button type="button" className="btn btn--quiet btn--sm" onClick={props.cancel}>
            <Square size={13} /> Cancel
          </button>
        )}
        <button type="button" className="btn btn--quiet btn--sm" onClick={loadSample}>
          <Sparkles size={14} /> Sample
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileInputRef.current?.click()}>
          <FileUp size={14} /> Open file
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => void handlePaste()}>
          <ClipboardPaste size={14} /> Paste
        </button>
        {text && (
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => props.setInput({ text: "", options: { ...opts, second: "" } })}
          >
            <RotateCcw size={14} /> Clear
          </button>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!displayedText}
            onClick={() => { props.copy(displayedText); markCopied("main"); }}
          >
            {copiedKey === "main" ? <Check size={14} /> : <Copy size={14} />}
            {copiedKey === "main" ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!displayedText && !props.result}
            onClick={downloadOutput}
          >
            <Download size={14} /> Download
          </button>
        </div>
      </div>

      {/* Mode & formatting bar */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <div className="pane__tabs" role="tablist" aria-label="JSON view mode" style={{ marginBottom: 0, flex: "1 1 380px", flexWrap: "wrap" }}>
          {(["raw", "tree", "table", "validate", "minify", "yaml", "schema", "path", "typescript", "diff"] as JsonView[]).map((id) => {
            const label = VIEW_TABS.find((t) => t.id === id)?.label ?? id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                className={view === id ? "is-active" : ""}
                onClick={() => setOpt({ view: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="micro">More</span>
          <select
            className="field"
            aria-label="All JSON operations"
            value={view}
            onChange={(e) => setOpt({ view: e.target.value })}
            style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}
          >
            {VIEW_TABS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="micro">Indent</span>
          <select
            className="field"
            aria-label="Indentation"
            value={indentOpt}
            onChange={(e) => setOpt({ indent: e.target.value })}
            style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
        </label>

        {hasOpt("sortKeys") && (
        <button
          type="button"
          className={`chip${doSortKeys ? " is-active" : ""}`}
          aria-pressed={doSortKeys}
          onClick={() => setOpt({ sortKeys: !doSortKeys })}
        >
          Sort keys
        </button>
        )}
      </div>

      {/* Mode-specific inline bar */}
      {view === "path" && (
        <div className="card" style={{ padding: 12, display: "grid", gap: 8, background: "var(--card-2)" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <label className="micro" htmlFor="jsonpath-query">JSONPath</label>
            <input
              id="jsonpath-query"
              className="field"
              value={pathQuery}
              placeholder="$.store.books[*].title"
              onChange={(e) => setOpt({ path: e.target.value })}
              style={{ flex: 1, minHeight: 36, fontFamily: "var(--font-mono)", fontSize: 13 }}
            />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["$", "$.store.books[*].title", "$.store.books[?(@.price>30)]", "$..author"].map((q) => (
              <button key={q} type="button" className="chip" style={{ minHeight: 28, fontSize: 11, fontFamily: "var(--font-mono)" }} onClick={() => setOpt({ path: q })}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {view === "yaml" && (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="micro">Direction</span>
          {(["auto", "json-to-yaml", "yaml-to-json"] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              className={`chip${yamlDir === dir ? " is-active" : ""}`}
              aria-pressed={yamlDir === dir}
              onClick={() => setOpt({ direction: dir })}
            >
              {dir === "auto" ? "Auto-detect" : dir === "json-to-yaml" ? "JSON → YAML" : "YAML → JSON"}
            </button>
          ))}
        </div>
      )}

      {view === "typescript" && (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label className="micro" htmlFor="ts-root-name">Root Interface</label>
          <input
            id="ts-root-name"
            className="field"
            value={rootName}
            onChange={(e) => setOpt({ rootName: e.target.value })}
            style={{ width: 200, minHeight: 34, fontFamily: "var(--font-mono)", fontSize: 13 }}
          />
        </div>
      )}

      {/* Split-pane editor + output */}
      <div className="generic-surface">
        {/* Left pane: Input */}
        <div
          className="pane"
          style={{
            minHeight: 420,
            borderColor: dragOver ? "var(--local)" : undefined,
            background: dragOver ? "var(--local-soft)" : undefined,
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <div className="pane__head" style={{ marginBottom: 10 }}>
            <div>
              <span className="micro">Input</span>
              <strong>{view === "diff" ? "Original JSON" : view === "yaml" ? "JSON or YAML" : "Source JSON"}</strong>
            </div>
            <span
              className="chip tnum"
              style={{
                minHeight: 26,
                fontSize: 11,
                color: syntaxBadge.tone === "ok" ? "var(--success-ink)" : syntaxBadge.tone === "error" ? "var(--danger-ink)" : "var(--ink-2)",
                background: syntaxBadge.tone === "ok" ? "var(--success-soft)" : syntaxBadge.tone === "error" ? "var(--danger-soft)" : "var(--card-2)",
              }}
            >
              {syntaxBadge.tone === "ok" ? <CheckCircle2 size={12} /> : syntaxBadge.tone === "error" ? <AlertCircle size={12} /> : null}
              <span style={{ maxWidth: 230, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{syntaxBadge.label}</span>
            </span>
          </div>

          <textarea
            className="field tool-textarea"
            aria-label="JSON input"
            value={text}
            onChange={(e) => props.setInput({ text: e.target.value })}
            placeholder='Paste JSON, drop a .json/.yaml file, or click Sample… e.g. {"hello": "world"}'
            spellCheck={false}
            rows={14}
          />

          {view === "diff" && (
            <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <label className="micro" htmlFor="json-diff-second">Comparison JSON</label>
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  onClick={() => props.setInput({ text: second, options: { ...opts, second: text } })}
                >
                  <ArrowLeftRight size={13} /> Swap
                </button>
              </div>
              <textarea
                id="json-diff-second"
                className="field tool-textarea"
                aria-label="Comparison JSON"
                value={second}
                onChange={(e) => setOpt({ second: e.target.value })}
                placeholder="Paste second JSON document to compare…"
                spellCheck={false}
                rows={7}
                style={{ minHeight: 140 }}
              />
            </div>
          )}
        </div>

        {/* Right pane: Live Stats + Output */}
        <div className="pane pane--output" style={{ minHeight: 420 }}>
          <div className="pane__head" style={{ marginBottom: 10 }}>
            <div>
              <span className="micro">Output · {VIEW_TABS.find((t) => t.id === view)?.label ?? view}</span>
              <strong>{live.errorMsg ? "Needs attention" : displayedText ? "Live preview" : "Ready"}</strong>
            </div>
            {view === "tree" && parsed && !parsed.error && (
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setExpandSignal((s) => ({ open: true, version: s.version + 1 }))}>Expand all</button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setExpandSignal((s) => ({ open: false, version: s.version + 1 }))}>Collapse all</button>
              </div>
            )}
          </div>

          {/* Document stats strip */}
          {stats && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 6, marginBottom: 12 }}>
              {[
                ["Size", formatBytes(stats.bytes)],
                ["Depth", stats.depth],
                ["Keys", stats.keys],
                ["Objects", stats.objects],
                ["Arrays", stats.arrays],
                ["Values", stats.values],
              ].map(([label, val]) => (
                <div key={String(label)} className="card" style={{ padding: "6px 8px", borderRadius: "var(--r-key)", background: "var(--card)" }}>
                  <div className="micro" style={{ fontSize: 9 }}>{label}</div>
                  <div className="tnum" style={{ fontSize: 13, fontWeight: 700 }}>{val}</div>
                </div>
              ))}
            </div>
          )}

          {live.minifyStats && (
            <div className="output-notice tnum" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <span>Before: <strong>{formatBytes(live.minifyStats.before)}</strong></span>
              <span>After: <strong>{formatBytes(live.minifyStats.after)}</strong></span>
              <span>Saved: <strong>{formatBytes(live.minifyStats.saved)}</strong> ({live.minifyStats.before ? Math.round((live.minifyStats.saved / live.minifyStats.before) * 100) : 0}%)</span>
            </div>
          )}

          {(props.error || live.errorMsg) && (
            <div className="output-error card" role="alert" style={{ marginBottom: 10 }}>
              <strong>Syntax / conversion issue</strong>
              <p className="muted">{props.error || live.errorMsg}</p>
            </div>
          )}

          {!text.trim() && !props.result ? (
            <div className="pane__placeholder">
              <strong className="muted">Paste or load JSON to begin</strong>
              <p className="muted">Instant formatting, validation, tree explorer, JSONPath, TypeScript types, YAML conversion, and diff — all inside this tab.</p>
              <button type="button" className="btn btn--quiet btn--sm" onClick={loadSample}>
                <Sparkles size={14} /> Load sample JSON
              </button>
            </div>
          ) : view === "tree" && parsed && !parsed.error ? (
            <div className="card" style={{ flex: 1, maxHeight: 460, overflow: "auto", padding: 12, background: "var(--inset)" }}>
              {copiedKey?.startsWith("path:") && (
                <p className="micro" style={{ marginBottom: 6, color: "var(--success-ink)" }}>Copied path: {copiedKey.slice(5)}</p>
              )}
              <JsonTreeNode
                value={doSortKeys ? sortKeys(parsed.value) : parsed.value}
                path="$"
                depth={0}
                expandSignal={expandSignal}
                onCopyPath={(p) => { props.copy(p); markCopied(`path:${p}`); }}
              />
            </div>
          ) : view === "table" && live.tableRows.length > 0 ? (
            <div className="preview preview--table card" style={{ flex: 1, maxHeight: 460 }}>
              <table>
                <thead>
                  <tr>{live.tableHeaders.map((h) => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {live.tableRows.slice(0, 250).map((row, idx) => (
                    <tr key={idx}>
                      {live.tableHeaders.map((h) => {
                        const cell = row[h];
                        return <td key={h}>{cell === undefined ? "" : typeof cell === "object" ? JSON.stringify(cell) : String(cell)}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : view === "diff" && !live.errorMsg && second.trim() ? (
            <div style={{ display: "grid", gap: 8, flex: 1, overflow: "auto", maxHeight: 460 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="chip" style={{ minHeight: 26, fontSize: 11, color: "var(--success-ink)", background: "var(--success-soft)" }}>
                  +{live.diffRows.filter((r) => r.type === "added").length} added
                </span>
                <span className="chip" style={{ minHeight: 26, fontSize: 11, color: "var(--danger-ink)", background: "var(--danger-soft)" }}>
                  -{live.diffRows.filter((r) => r.type === "removed").length} removed
                </span>
                <span className="chip" style={{ minHeight: 26, fontSize: 11, color: "var(--accent-ink)", background: "var(--accent-soft)" }}>
                  ~{live.diffRows.filter((r) => r.type === "changed").length} changed
                </span>
              </div>
              <pre className="dsh-feature-text" style={{ flex: 1 }}>
                {displayedText}
              </pre>
            </div>
          ) : (
            <pre className="dsh-feature-text" style={{ flex: 1 }}>
              {displayedText}
            </pre>
          )}
        </div>
      </div>
    </section>
  );
}

(JsonStudioSurface as FeatureSurface).managesOptions = true;
registerSurface("json-studio", JsonStudioSurface, { managesOptions: true });
export default JsonStudioSurface;
