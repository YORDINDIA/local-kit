import { useCallback, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Papa from "papaparse";
import {
  Check, ClipboardPaste, Copy, Download, FileUp, Play, RotateCcw, Search, Sparkles, Square, Upload,
} from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";
import { csvText, flatten, inserts, createTable } from "./helpers/shared";
import { InteractiveChartPanel, type ChartKind } from "./csv-chart.surface";
import { t as coreT } from "../../core/i18n";

type CsvView =
  | "table" | "columns" | "chart" | "json" | "from-json" | "clean"
  | "sort" | "duplicates" | "missing" | "split" | "merge" | "validate"
  | "format" | "sql" | "tsv" | "from-tsv" | "delimiter";

const VIEW_TABS: Array<{ id: CsvView; labelKey: string }> = [
  { id: "table", labelKey: "tool.csv.view.table" },
  { id: "columns", labelKey: "tool.csv.view.profile" },
  { id: "chart", labelKey: "tool.csv.view.chart" },
  { id: "json", labelKey: "tool.csv.view.csvToJson" },
  { id: "from-json", labelKey: "tool.csv.view.jsonToCsv" },
  { id: "clean", labelKey: "tool.csv.view.clean" },
  { id: "sort", labelKey: "tool.csv.view.sort" },
  { id: "duplicates", labelKey: "tool.csv.view.duplicates" },
  { id: "missing", labelKey: "tool.csv.view.missing" },
  { id: "split", labelKey: "tool.csv.view.split" },
  { id: "merge", labelKey: "tool.csv.view.merge" },
  { id: "validate", labelKey: "tool.csv.view.validate" },
  { id: "format", labelKey: "tool.csv.view.format" },
  { id: "sql", labelKey: "tool.csv.view.sqlInsert" },
  { id: "tsv", labelKey: "tool.csv.view.csvToTsv" },
  { id: "from-tsv", labelKey: "tool.csv.view.tsvToCsv" },
  { id: "delimiter", labelKey: "tool.csv.view.delimiter" },
];

const SAMPLE_CSV = `id,name,department,role,salary,city
1,Alice Chen,Engineering,Staff Engineer,165000,San Francisco
2,Bob Patel,Design,Product Designer,132000,New York
3,Casey Rivera,Engineering,Backend Engineer,148000,Austin
4,Devon Brooks,Operations,Ops Lead,112000,Chicago
5,Elliot Park,Marketing,Growth Lead,,Toronto
6,Bob Patel,Design,Product Designer,132000,New York
7,Finley Kim,Engineering,Frontend Engineer,139000,Seattle`;

const SAMPLE_JSON_ARRAY = JSON.stringify([
  { id: 1, name: "Alice Chen", role: "Staff Engineer", salary: 165000 },
  { id: 2, name: "Bob Patel", role: "Product Designer", salary: 132000 },
  { id: 3, name: "Casey Rivera", role: "Backend Engineer", salary: 148000 },
], null, 2);

const SAMPLE_TSV = "id\tname\tscore\n1\tAlice\t94\n2\tBob\t88\n3\tCasey\t91";

function resolveDelimiter(raw: string): string | undefined {
  if (!raw || raw === "auto") return undefined;
  if (raw === "tab" || raw === "\\t" || raw === "\t") return "\t";
  if (raw === "comma") return ",";
  if (raw === "semicolon") return ";";
  if (raw === "pipe") return "|";
  return raw.slice(0, 1);
}

function parseInputTable(
  text: string,
  delimiterOpt: string,
  hasHeader: boolean,
  isJsonSource: boolean,
): { headers: string[]; rows: Record<string, string>[]; detectedDelimiter: string; errors: string[] } {
  const trimmed = text.trim();
  if (!trimmed) return { headers: [], rows: [], detectedDelimiter: ",", errors: [] };

  if (isJsonSource || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const val = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(val) ? val : [val];
      if (arr.length && arr.every((v) => v && typeof v === "object" && !Array.isArray(v))) {
        const flat = arr.map((v) => flatten(v));
        const headers = Array.from(new Set(flat.flatMap((v) => Object.keys(v))));
        const rows = flat.map((v) => Object.fromEntries(headers.map((h) => [h, v[h] === undefined || v[h] === null ? "" : String(v[h])])));
        return { headers, rows, detectedDelimiter: ",", errors: [] };
      }
    } catch {
      if (isJsonSource) return { headers: [], rows: [], detectedDelimiter: ",", errors: ["Invalid JSON array of objects."] };
    }
  }

  const delim = resolveDelimiter(delimiterOpt);
  if (!hasHeader) {
    const res = Papa.parse<string[]>(text, { header: false, delimiter: delim, skipEmptyLines: "greedy" });
    const cols = Math.max(0, ...res.data.map((r) => r.length));
    const headers = Array.from({ length: cols }, (_, i) => `Column ${i + 1}`);
    const rows = res.data.map((r) => Object.fromEntries(headers.map((h, i) => [h, String(r[i] ?? "")])));
    return {
      headers,
      rows,
      detectedDelimiter: res.meta.delimiter || delim || ",",
      errors: res.errors.map((e) => `Row ${e.row ?? "?"}: ${e.message}`),
    };
  }

  const res = Papa.parse<Record<string, string>>(text, {
    header: true,
    delimiter: delim,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const headers = (res.meta.fields ?? []).filter((h) => h !== "");
  const rows = res.data.map((r) => Object.fromEntries(headers.map((h) => [h, String(r[h] ?? "")])));
  return {
    headers,
    rows,
    detectedDelimiter: res.meta.delimiter || delim || ",",
    errors: res.errors.map((e) => `Row ${e.row ?? "?"}: ${e.message}`),
  };
}

function CsvStudioSurface(props: FeatureSurfaceProps) {
  const { t: translate } = props;
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const presetView = String(props.spec.preset?.view ?? "table");
  const view = (String(opts.view ?? presetView) || "table") as CsvView;
  const delimiter = String(opts.delimiter ?? (view === "from-tsv" ? "\t" : "auto"));
  const hasHeader = opts.hasHeader !== false;
  const hasOpt = (key: string) => (props.spec.options ?? []).some((o) => o.key === key);
  const query = typeof opts.query === "string" ? opts.query : "";
  const sortBy = typeof opts.sortBy === "string" ? opts.sortBy : "";
  const descending = Boolean(opts.descending);
  const toDelim = String(opts.to ?? ";");
  const dialect = String(opts.dialect ?? "postgres");
  const tableName = String(opts.table ?? "data");
  const splitCol = String(opts.column ?? "");
  const splitBy = String(opts.splitBy ?? " ");
  const mergeCols = String(opts.columns ?? "");
  const mergeTarget = String(opts.target ?? "merged");
  const mergeSep = String(opts.separator ?? " ");
  const chartType = (String(opts.chart ?? "bar") as ChartKind) || "bar";
  const chartX = String(opts.x ?? "");
  const chartY = String(opts.y ?? "");
  const chartTitle = String(opts.title ?? "");
  const removeDupes = Boolean(opts.remove);

  const text = props.input.text ?? "";
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [copied, setCopied] = useState(false);

  const setOpt = useCallback((patch: Record<string, unknown>) => {
    props.setInput({ options: { ...opts, ...patch } });
  }, [opts, props]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    const isTsv = /\.tsv$/i.test(file.name);
    const isJson = /\.json$/i.test(file.name);
    props.setInput({
      text: content,
      options: {
        ...opts,
        delimiter: isTsv ? "\t" : opts.delimiter ?? "auto",
        view: isJson && view === "table" ? "from-json" : view,
      },
    });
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
    if (view === "from-json" || props.spec.id === "json-to-sql") {
      props.setInput({ text: SAMPLE_JSON_ARRAY });
    } else if (view === "from-tsv") {
      props.setInput({ text: SAMPLE_TSV, options: { ...opts, delimiter: "\t" } });
    } else {
      props.setInput({ text: SAMPLE_CSV, options: { ...opts, delimiter: "auto" } });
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

  const parsed = useMemo(
    () => parseInputTable(text, delimiter, hasHeader, view === "from-json" || props.spec.id === "json-to-sql"),
    [text, delimiter, hasHeader, view, props.spec.id],
  );

  // Also allow result.json rows when text hasn't been parsed directly
  const activeHeaders = parsed.headers.length
    ? parsed.headers
    : Array.isArray((props.result?.json as { headers?: unknown } | undefined)?.headers)
      ? (props.result!.json as { headers: string[] }).headers
      : [];
  const activeRows = parsed.rows.length
    ? parsed.rows
    : Array.isArray((props.result?.json as { rows?: unknown } | undefined)?.rows)
      ? (props.result!.json as { rows: Record<string, string>[] }).rows
      : [];

  const filteredRows = useMemo(() => {
    let list = activeRows;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((row) => Object.values(row).some((val) => String(val).toLowerCase().includes(q)));
    }
    if (sortBy && activeHeaders.includes(sortBy)) {
      const numeric = list.every((r) => r[sortBy]?.trim() !== "" && Number.isFinite(Number(r[sortBy])));
      list = [...list].sort((a, b) => {
        const av = a[sortBy] ?? "";
        const bv = b[sortBy] ?? "";
        const cmp = numeric ? Number(av) - Number(bv) : av.localeCompare(bv);
        return descending ? -cmp : cmp;
      });
    }
    return list;
  }, [activeRows, activeHeaders, query, sortBy, descending]);

  const columnProfiles = useMemo(() => activeHeaders.map((header) => {
    const values = activeRows.map((r) => r[header] ?? "");
    const nonempty = values.filter((v) => v.trim() !== "");
    const numeric = nonempty.filter((v) => Number.isFinite(Number(v))).map(Number);
    const kind = numeric.length === nonempty.length && nonempty.length ? "number"
      : nonempty.every((v) => /^\d{4}-\d{2}-\d{2}/.test(v)) ? "date"
      : nonempty.every((v) => /@/.test(v)) ? "email"
      : nonempty.every((v) => /^https?:\/\//.test(v)) ? "url"
      : nonempty.every((v) => /^(true|false|yes|no|0|1)$/i.test(v)) ? "boolean" : "string";
    return {
      header,
      type: kind,
      missing: values.length - nonempty.length,
      distinct: new Set(nonempty).size,
      min: numeric.length ? Math.min(...numeric) : null,
      max: numeric.length ? Math.max(...numeric) : null,
      mean: numeric.length ? Math.round((numeric.reduce((s, v) => s + v, 0) / numeric.length) * 100) / 100 : null,
    };
  }), [activeHeaders, activeRows]);

  // Rows behind the clean and duplicates CSV output. The JSON download reads the same rows.
  const outputRows = useMemo<Record<string, string>[] | null>(() => {
    if (view === "clean") {
      const seen = new Set<string>();
      return activeRows
        .map((r) => Object.fromEntries(activeHeaders.map((h) => [h, (r[h] ?? "").trim()])))
        .filter((r) => Object.values(r).some((v) => v !== ""))
        .filter((r) => {
          const k = activeHeaders.map((h) => r[h]).join("\u0000");
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
    }
    if (view === "duplicates") {
      const groups = new Map<string, number[]>();
      activeRows.forEach((row, i) => {
        const k = activeHeaders.map((h) => row[h] ?? "").join("\u0000");
        groups.set(k, [...(groups.get(k) ?? []), i]);
      });
      if (removeDupes) {
        return activeRows.filter((_, i) => {
          const k = activeHeaders.map((h) => activeRows[i][h] ?? "").join("\u0000");
          return groups.get(k)![0] === i;
        });
      }
      const dupIdx = new Set<number>();
      groups.forEach((idx) => { if (idx.length > 1) idx.forEach((n) => dupIdx.add(n)); });
      return activeRows.filter((_, i) => dupIdx.has(i));
    }
    return null;
  }, [view, activeRows, activeHeaders, removeDupes]);

  const noDuplicateRows = view === "duplicates" && !removeDupes && (outputRows?.length ?? 0) === 0;
  const jsonRows = outputRows ?? filteredRows;

  const textOutput = useMemo(() => {
    if (!text.trim() && !props.result?.text) return "";
    if (props.result?.text && !text.trim()) return props.result.text;
    if (!activeHeaders.length && !activeRows.length) return props.result?.text ?? "";
    try {
      if (view === "json") return JSON.stringify(filteredRows, null, 2);
      if (view === "from-json") {
        const fromJson = csvText({ headers: activeHeaders, rows: filteredRows }, resolveDelimiter(delimiter) ?? ",");
        return hasHeader ? fromJson : fromJson.split("\n").slice(1).join("\n");
      }
      if (view === "format") return csvText({ headers: activeHeaders, rows: filteredRows });
      if (view === "tsv") return csvText({ headers: activeHeaders, rows: filteredRows }, "\t");
      if (view === "from-tsv") return csvText({ headers: activeHeaders, rows: filteredRows }, ",");
      if (view === "delimiter") return csvText({ headers: activeHeaders, rows: filteredRows }, resolveDelimiter(toDelim) ?? ";");
      if (view === "sql") {
        return [
          createTable(activeHeaders, tableName || "data", dialect),
          inserts(activeHeaders, filteredRows, tableName || "data", dialect),
        ].join("\n\n");
      }
      if (view === "clean") {
        return csvText({ headers: activeHeaders, rows: outputRows ?? [] });
      }
      if (view === "duplicates") {
        if (noDuplicateRows) return "No duplicate rows found.";
        return csvText({ headers: activeHeaders, rows: outputRows ?? [] });
      }
      if (view === "validate") {
        const issues: string[] = [...parsed.errors];
        const counts = new Map<string, number>();
        activeHeaders.forEach((h) => counts.set(h, (counts.get(h) ?? 0) + 1));
        counts.forEach((c, h) => { if (c > 1) issues.push(`Duplicate header "${h}" (${c}×).`); });
        const emptyRows = activeRows.filter((r) => activeHeaders.every((h) => !(r[h] ?? "").trim())).length;
        if (emptyRows) issues.push(`${emptyRows} empty row(s).`);
        return issues.join("\n") || `CSV is valid (${activeRows.length} rows, ${activeHeaders.length} columns).`;
      }
      if (view === "split" && activeHeaders.length) {
        const col = activeHeaders.includes(splitCol) ? splitCol : activeHeaders[0];
        const partsCount = Math.max(1, ...activeRows.map((r) => (r[col] ?? "").split(splitBy || " ").length));
        const newNames = Array.from({ length: partsCount }, (_, i) => `${col}_${i + 1}`);
        const idx = activeHeaders.indexOf(col);
        const headers = [...activeHeaders.slice(0, idx + 1), ...newNames, ...activeHeaders.slice(idx + 1)];
        const rows = activeRows.map((r) => {
          const parts = (r[col] ?? "").split(splitBy || " ");
          return { ...r, ...Object.fromEntries(newNames.map((n, i) => [n, parts[i] ?? ""])) };
        });
        return csvText({ headers, rows });
      }
      if (view === "merge") {
        const cols = mergeCols.split(",").map((s) => s.trim()).filter((c) => activeHeaders.includes(c));
        const chosen = cols.length >= 2 ? cols : activeHeaders.slice(0, 2);
        if (chosen.length < 2) return "Need at least two columns to merge.";
        const target = mergeTarget || chosen.join("_");
        const headers = [...activeHeaders.filter((h) => !chosen.includes(h)), target];
        const rows = activeRows.map((r) => ({
          ...Object.fromEntries(Object.entries(r).filter(([k]) => !chosen.includes(k))),
          [target]: chosen.map((c) => r[c] ?? "").join(mergeSep),
        }));
        return csvText({ headers, rows });
      }
      return props.result?.text ?? csvText({ headers: activeHeaders, rows: filteredRows });
    } catch (err) {
      return (err as Error).message;
    }
  }, [text, props.result, activeHeaders, activeRows, filteredRows, view, toDelim, tableName, dialect, removeDupes, parsed.errors, splitCol, splitBy, mergeCols, mergeTarget, mergeSep, outputRows, noDuplicateRows]);

  const downloadTsvJson = () => {
    const out = JSON.stringify(filteredRows, null, 2);
    const url = URL.createObjectURL(new Blob([out + "\n"], { type: "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${props.spec.id}.json`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const downloadJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(jsonRows, null, 2)], { type: "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${props.spec.id}.json`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const isTextOutputView = ["json", "from-json", "clean", "duplicates", "split", "merge", "validate", "format", "sql", "tsv", "from-tsv", "delimiter"].includes(view);

  const downloadOutput = () => {
    const out = textOutput || props.result?.text || "";
    if (!out) {
      props.download();
      return;
    }
    const ext = view === "json" ? "json" : view === "sql" ? (props.spec.id === "json-to-sql" ? "txt" : "sql") : view === "tsv" ? "tsv" : "csv";
    const blob = new Blob([out], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${props.spec.id}.${ext}`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  return (
    <section className="feature-surface dsh-feature-surface dsh-feature-csv" data-qa="feature-csv" aria-label="CSV Studio">
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.json,.txt,text/csv"
        className="sr-only"
        onChange={onFileChange}
        aria-label={t("tool.csv.openAria")}
      />

      {/* Primary toolbar: Run MUST remain first button */}
      <div className="dsh-feature-toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
          <Play size={14} /> {t("action.run")}
        </button>
        {props.status === "running" && (
          <button type="button" className="btn btn--quiet btn--sm" onClick={props.cancel}>
            <Square size={13} /> {t("action.cancel")}
          </button>
        )}
        <button type="button" className="btn btn--quiet btn--sm" onClick={loadSample}>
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
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!textOutput && !props.result}
            onClick={() => { props.copy(textOutput || undefined); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? t("tool.copied") : t("action.copy")}
          </button>
          {!noDuplicateRows && (
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!textOutput && !props.result}
            onClick={downloadOutput}
          >
            <Download size={14} /> {t("action.download")}
          </button>
          )}
          {["csv-analyzer", "csv-cleaner", "csv-delimiter-converter", "csv-duplicates"].includes(props.spec.id) && jsonRows.length > 0 && (
            <button type="button" className="btn btn--quiet btn--sm" onClick={downloadJson}>
              <Download size={14} /> {t("tool.csv.downloadJson")}
            </button>
          )}
          {props.spec.id === "tsv-to-csv" && (
            <button type="button" className="btn btn--quiet btn--sm" disabled={!filteredRows.length} onClick={downloadTsvJson}>
              <Download size={14} /> {t("tool.csv.downloadJson")}
            </button>
          )}
        </div>
      </div>

      {/* View switcher & delimiter / header controls */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <div className="pane__tabs" role="tablist" aria-label={t("tool.csv.viewModeAria")} style={{ marginBottom: 0, flex: "1 1 360px", flexWrap: "wrap" }}>
          {(["table", "columns", "chart", "json", "from-json", "clean", "sort", "sql", "validate"] as CsvView[]).map((id) => {
            const tab = VIEW_TABS.find((x) => x.id === id);
            const label = tab ? t(tab.labelKey) : id;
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
          <span className="micro">{t("tool.csv.tool")}</span>
          <select
            className="field"
            aria-label={t("tool.csv.allOpsAria")}
            value={view}
            onChange={(e) => setOpt({ view: e.target.value })}
            style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}
          >
            {VIEW_TABS.map((tab) => <option key={tab.id} value={tab.id}>{t(tab.labelKey)}</option>)}
          </select>
        </label>

        {hasOpt("delimiter") && (
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="micro">{t("tool.csv.view.delimiter")}</span>
          <select
            className="field"
            aria-label={t("tool.csv.view.delimiter")}
            value={delimiter}
            onChange={(e) => setOpt({ delimiter: e.target.value })}
            style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}
          >
            <option value="auto">{t("tool.csv.delim.auto")}</option>
            <option value=",">{t("tool.csv.delim.comma")}</option>
            <option value=";">{t("tool.csv.delim.semicolon")}</option>
            <option value="\t">{t("tool.csv.delim.tab")}</option>
            <option value="|">{t("tool.csv.delim.pipe")}</option>
          </select>
        </label>
        )}

        {hasOpt("hasHeader") && (
        <button
          type="button"
          className={`chip${hasHeader ? " is-active" : ""}`}
          aria-pressed={hasHeader}
          onClick={() => setOpt({ hasHeader: !hasHeader })}
        >
          {t("tool.csv.hasHeader")}
        </button>
        )}
      </div>

      {/* Mode-specific inline options */}
      {view === "sql" && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.dialect")}</span>
            <select className="field" value={dialect} onChange={(e) => setOpt({ dialect: e.target.value })} style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}>
              <option value="postgres">PostgreSQL</option>
              <option value="mysql">MySQL</option>
              <option value="mssql">SQL Server</option>
            </select>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.view.table")}</span>
            <input className="field" value={tableName} onChange={(e) => setOpt({ table: e.target.value })} style={{ width: 150, minHeight: 34, fontSize: 12 }} />
          </label>
        </div>
      )}

      {view === "delimiter" && (
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span className="micro">{t("tool.csv.convertTo")}</span>
          <select className="field" value={toDelim} onChange={(e) => setOpt({ to: e.target.value })} style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}>
            <option value=",">{t("tool.csv.delim.comma")}</option>
            <option value=";">{t("tool.csv.delim.semicolon")}</option>
            <option value="tab">{t("tool.csv.delim.tab")}</option>
            <option value="|">{t("tool.csv.delim.pipe")}</option>
          </select>
        </div>
      )}

      {view === "duplicates" && (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            className={`chip${removeDupes ? " is-active" : ""}`}
            aria-pressed={removeDupes}
            onClick={() => setOpt({ remove: !removeDupes })}
          >
            {t("tool.csv.removeDuplicates")}
          </button>
        </div>
      )}

      {view === "split" && activeHeaders.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.column")}</span>
            <select className="field" value={splitCol || activeHeaders[0]} onChange={(e) => setOpt({ column: e.target.value })} style={{ width: "auto", minHeight: 34, padding: "4px 28px 4px 10px", fontSize: 12 }}>
              {activeHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.splitBy")}</span>
            <input className="field" value={splitBy} onChange={(e) => setOpt({ splitBy: e.target.value })} style={{ width: 90, minHeight: 34, fontSize: 12 }} />
          </label>
        </div>
      )}

      {view === "merge" && activeHeaders.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.columnsCommaSep")}</span>
            <input className="field" placeholder={activeHeaders.slice(0, 2).join(", ")} value={mergeCols} onChange={(e) => setOpt({ columns: e.target.value })} style={{ width: 200, minHeight: 34, fontSize: 12 }} />
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.target")}</span>
            <input className="field" value={mergeTarget} onChange={(e) => setOpt({ target: e.target.value })} style={{ width: 130, minHeight: 34, fontSize: 12 }} />
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span className="micro">{t("tool.csv.separator")}</span>
            <input className="field" value={mergeSep} onChange={(e) => setOpt({ separator: e.target.value })} style={{ width: 70, minHeight: 34, fontSize: 12 }} />
          </label>
        </div>
      )}

      {/* Dropzone & Input Textarea */}
      <div
        className="card"
        style={{
          padding: 14,
          display: "grid",
          gap: 10,
          borderColor: dragOver ? "var(--local)" : undefined,
          background: dragOver ? "var(--local-soft)" : undefined,
        }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Upload size={15} style={{ color: "var(--local)" }} />
            <strong style={{ fontSize: 13 }}>{t("tool.csv.inputTitle")}</strong>
            <span className="micro muted">{t("tool.csv.dropHint")}</span>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="micro tnum">
              {t("tool.csv.rowsCols", { rows: activeRows.length, cols: activeHeaders.length })}
              {text.trim() ? t("tool.csv.delimInfo", { delim: parsed.detectedDelimiter === "\t" ? "TAB" : JSON.stringify(parsed.detectedDelimiter) }) : ""}
            </span>
          </div>
        </div>
        <textarea
          className="field tool-textarea"
          aria-label={t("tool.csv.inputAria")}
          value={text}
          onChange={(e) => props.setInput({ text: e.target.value })}
          placeholder={t("tool.csv.inputPlaceholder")}
          spellCheck={false}
          rows={6}
          style={{ minHeight: 130 }}
        />
      </div>

      {/* Filter & Sort bar */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--ink-3)", pointerEvents: "none" }} />
          <input
            className="field"
            aria-label={t("tool.csv.filterAria")}
            placeholder={t("tool.csv.filterPlaceholder")}
            value={query}
            onChange={(e) => setOpt({ query: e.target.value })}
            style={{ paddingLeft: 34, minHeight: 36, fontSize: 13 }}
          />
        </div>
        {activeHeaders.length > 0 && (
          <>
            <select
              className="field"
              aria-label={t("tool.csv.sortAria")}
              value={sortBy}
              onChange={(e) => setOpt({ sortBy: e.target.value })}
              style={{ width: "auto", minHeight: 36, padding: "4px 28px 4px 10px", fontSize: 12 }}
            >
              <option value="">{t("tool.csv.sortBy")}</option>
              {activeHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            {sortBy && (
              <button
                type="button"
                className={`chip${descending ? " is-active" : ""}`}
                aria-pressed={descending}
                onClick={() => setOpt({ descending: !descending })}
              >
                {descending ? t("tool.csv.desc") : t("tool.csv.asc")}
              </button>
            )}
          </>
        )}
        <span className="micro tnum">
          {t("tool.csv.showing", { shown: filteredRows.length, total: activeRows.length })}
        </span>
      </div>

      {props.error && (
        <div className="output-error card" role="alert">
          <strong>{t("tool.csv.runnerStopped")}</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}

      {/* Output area */}
      {view === "chart" ? (
        <InteractiveChartPanel
          headers={activeHeaders}
          rows={filteredRows}
          chartType={chartType}
          xCol={chartX}
          yCol={chartY}
          title={chartTitle}
          onChartTypeChange={(t) => setOpt({ chart: t })}
          onXChange={(c) => setOpt({ x: c })}
          onYChange={(c) => setOpt({ y: c })}
          onTitleChange={(t) => setOpt({ title: t })}
          fileBase={props.spec.id}
          t={t}
        />
      ) : view === "columns" || view === "missing" ? (
        <div className="dsh-feature-html" style={{ padding: 0 }}>
          {columnProfiles.length === 0 ? (
            <div className="pane__placeholder">
              <strong className="muted">{t("tool.csv.noProfile")}</strong>
              <p className="muted">{t("tool.csv.noProfileHint")}</p>
            </div>
          ) : (
            <div className="preview preview--table" style={{ border: 0, marginTop: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>{t("tool.csv.column")}</th>
                    <th>{t("tool.option.commitType")}</th>
                    <th>{t("tool.csv.view.missing")}</th>
                    <th>{t("tool.csv.stat.missingPct")}</th>
                    <th>{t("tool.csv.stat.distinct")}</th>
                    <th>{t("tool.csv.stat.min")}</th>
                    <th>{t("tool.csv.stat.max")}</th>
                    <th>{t("tool.csv.stat.mean")}</th>
                  </tr>
                </thead>
                <tbody>
                  {columnProfiles.map((c) => (
                    <tr key={c.header}>
                      <td><strong>{c.header}</strong></td>
                      <td><span className="chip" style={{ minHeight: 22, fontSize: 10 }}>{c.type}</span></td>
                      <td className="tnum">{c.missing}</td>
                      <td className="tnum">{activeRows.length ? Math.round((c.missing / activeRows.length) * 1000) / 10 : 0}%</td>
                      <td className="tnum">{c.distinct}</td>
                      <td className="tnum">{c.min ?? "—"}</td>
                      <td className="tnum">{c.max ?? "—"}</td>
                      <td className="tnum">{c.mean ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : isTextOutputView ? (
        <pre className="dsh-feature-text">
          {textOutput || t("tool.csv.outputPlaceholder")}
        </pre>
      ) : (
        <div className="dsh-feature-html" style={{ padding: 0 }}>
          {activeHeaders.length === 0 ? (
            <div className="pane__placeholder">
              <strong className="muted">{t("tool.csv.noData")}</strong>
              <p className="muted">{t("tool.csv.noDataHint")}</p>
            </div>
          ) : (
            <div className="preview preview--table" style={{ border: 0, marginTop: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    {activeHeaders.map((header) => (
                      <th key={header}>
                        <button
                          type="button"
                          onClick={() => setOpt({ sortBy: header, descending: sortBy === header ? !descending : false })}
                          style={{ font: "inherit", textTransform: "inherit", letterSpacing: "inherit", display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          {header}
                          {sortBy === header ? (descending ? " ↓" : " ↑") : ""}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.slice(0, 250).map((row, index) => (
                    <tr key={index}>
                      <td className="tnum faint">{index + 1}</td>
                      {activeHeaders.map((header) => <td key={header}>{row[header] ?? ""}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredRows.length > 250 && (
                <p className="micro">{t("tool.csv.showingLimit", { count: filteredRows.length })}</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

(CsvStudioSurface as FeatureSurface).managesOptions = true;
registerSurface("csv-studio", CsvStudioSurface, { managesOptions: true });
export default CsvStudioSurface;
