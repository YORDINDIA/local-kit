import { useEffect, useRef, useState } from "react";
import { Archive, Check, Copy, Download, FileArchive, FolderUp, RotateCcw, Square, Upload, X } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { entryBlob, readZip, type UnzippedFile } from "./helpers/zip";
import { t as coreT } from "../../core/i18n";

interface ZipRow {
  name: string;
  bytes?: number;
  readable?: string;
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i += 1;
  }
  return `${size >= 100 || i === 0 ? Math.round(size) : size.toFixed(1)} ${units[i]}`;
}

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}

function baseFileName(path: string): string {
  return path.split("/").pop() || path;
}

function ZipToolSurface({ spec, input, result, status, progress, error, setInput, run, cancel, download, copy, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const tab = String(opts.tab ?? spec.preset?.tab ?? "extract");
  const compression = String(opts.compression ?? "balanced");
  const archiveName = String(opts.archiveName ?? "archive");
  const selected = Array.isArray(opts.selected) ? (opts.selected as string[]) : [];
  const files = input.files ?? [];
  const rows = (result?.json as ZipRow[] | undefined) ?? [];
  const [copied, setCopied] = useState(false);
  const [entries, setEntries] = useState<UnzippedFile[]>([]);
  const [entryError, setEntryError] = useState("");
  const chosenEntries = selected.length ? entries.filter((e) => selected.includes(e.name)) : entries;

  const setOpt = (key: string, value: unknown) => {
    setInput({ options: { ...opts, tab, [key]: value } });
  };

  useEffect(() => {
    if (spec.preset?.tab && opts.tab !== spec.preset.tab) {
      setInput({ options: { ...opts, tab: spec.preset.tab } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  // Extract mode lists each entry from the selected archive and saves it under its own name.
  const archive = files[0];
  useEffect(() => {
    let active = true;
    setEntries([]);
    setEntryError("");
    if (tab !== "extract" || !archive) return;
    void archive.arrayBuffer()
      .then((buffer) => readZip(new Uint8Array(buffer)))
      .then((list) => { if (active) setEntries(list); })
      .catch((err: unknown) => { if (active) setEntryError(err instanceof Error ? err.message : "This archive could not be opened."); });
    return () => { active = false; };
  }, [tab, archive]);

  const addFiles = (incoming: File[]) => {
    if (!incoming.length) return;
    if (tab === "create") {
      setInput({ files: [...files, ...incoming] });
    } else {
      setInput({ files: [incoming[0]], options: { ...opts, tab, selected: [] } });
    }
  };

  const toggleEntry = (name: string) => {
    const next = selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name];
    setOpt("selected", next);
  };

  const handleCopy = () => {
    if (!result?.text) return;
    copy(result.text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  // Extract shows each entry as its own Save row. A header button repeats a row only when the name matches.
  const savedNames = new Set(chosenEntries.map((e) => baseFileName(e.name)));

  const actionLabel = tab === "create" ? "Create ZIP" : tab === "browse" ? "Browse archive" : selected.length ? `Extract (${selected.length})` : "Extract all";

  return (
    <section className="feature-surface zip-tool-surface" data-qa="feature-zip" aria-label="ZIP archive studio">
      <input
        ref={fileRef}
        type="file"
        accept={tab === "create" ? undefined : ".zip,application/zip"}
        multiple={tab === "create"}
        className="sr-only"
        aria-label="Choose archive or files"
        onChange={(e) => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }}
      />
      <input
        ref={folderRef}
        type="file"
        multiple
        className="sr-only"
        {...({ webkitdirectory: "" } as Record<string, string>)}
        aria-label="Choose folder"
        onChange={(e) => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }}
      />

      <div className="generic-surface">
        <div className="pane pane--input">
          <div className="pane__head">
            <div>
              <span className="micro">Archive</span>
              <strong>{spec.name}</strong>
            </div>
            <span className="chip">{tab.toUpperCase()}</span>
          </div>

          <div className="pane__tabs" role="tablist" aria-label="ZIP mode">
            {[
              ["create", "Create"],
              ["browse", "Browse"],
              ["extract", "Extract"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={tab === value ? "is-active" : ""}
                onClick={() => setOpt("tab", value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className="dropzone card"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <FileArchive size={22} />
            <strong>
              {files.length
                ? `${files.length} file${files.length === 1 ? "" : "s"} selected (${formatBytes(files.reduce((s, f) => s + f.size, 0))})`
                : tab === "create" ? "Drop files or folders to zip" : "Drop a .zip archive"}
            </strong>
            <span className="muted">All compression and extraction runs locally in memory.</span>
            <div className="dropzone__actions">
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> {tab === "create" ? "Add files" : "Choose .zip"}
              </button>
              {tab === "create" && (
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => folderRef.current?.click()}>
                  <FolderUp size={14} /> Add folder
                </button>
              )}
              {files.length > 0 && (
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setInput({ files: [] })}>
                  <X size={14} /> Clear
                </button>
              )}
            </div>
            {files.length > 0 && (
              <ul className="file-list">
                {files.slice(0, 6).map((f, i) => (
                  <li key={`${f.name}-${i}`}>
                    <span className="file-list__ext micro">{f.name.split(".").pop()?.toUpperCase() || "FILE"}</span>
                    <span>{f.webkitRelativePath || f.name}</span>
                    <span className="muted tnum">{formatBytes(f.size)}</span>
                  </li>
                ))}
                {files.length > 6 && <li className="muted">+{files.length - 6} more files</li>}
              </ul>
            )}
          </div>

          {tab === "create" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 160px", gap: 10, marginTop: 14 }}>
              <label className="option-field">
                <span className="option-label">Archive name</span>
                <input type="text" className="field" value={archiveName} onChange={(e) => setOpt("archiveName", e.target.value)} />
              </label>
              <label className="option-field">
                <span className="option-label">Compression</span>
                <select className="field" value={compression} onChange={(e) => setOpt("compression", e.target.value)}>
                  <option value="store">Store (0)</option>
                  <option value="fast">Fast (1)</option>
                  <option value="balanced">Balanced (6)</option>
                  <option value="smallest">Smallest (9)</option>
                </select>
              </label>
            </div>
          )}

          <div className="pane__actions">
            {status === "running" ? (
              <button type="button" className="btn btn--quiet" onClick={cancel}>
                <Square size={14} /> Cancel
              </button>
            ) : (
              <button type="button" className="btn btn--primary" disabled={!files.length} onClick={run}>
                <Archive size={15} /> {actionLabel}
              </button>
            )}
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => setInput({ files: [], options: { tab, compression: "balanced", archiveName: "archive", selected: [] } })}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          {status === "running" && (
            <div className="workspace-progress">
              <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max(8, progress)}%` }} /></div>
              <span className="micro tnum">{Math.round(progress)}% processing archive</span>
            </div>
          )}
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">Output</span>
              <strong>{result ? `${result.metadata?.entries ?? rows.length} entries` : "Waiting to run"}</strong>
            </div>
            {result?.metadata?.bytes && (
              <span className="micro tnum">{formatBytes(Number(result.metadata.bytes))}</span>
            )}
          </div>

          {error ? (
            <div className="output-error card">
              <strong>Archive error</strong>
              <p className="muted">{error}</p>
            </div>
          ) : result ? (
            <>
              <div className="output-actions">
                {result.text && (
                  <button type="button" className="btn btn--quiet btn--sm" onClick={handleCopy}>
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy list"}
                  </button>
                )}
                {tab === "browse" && rows.length > 0 && (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => saveBlob(new Blob([rows.map((r) => `${r.name}\t${r.bytes ?? ""}`).join("\n") + "\n"], { type: "text/plain;charset=utf-8" }), `${spec.id}.txt`)}
                  >
                    <Download size={14} /> Download listing (.txt)
                  </button>
                )}
                {(result.files ?? []).map((f, idx) => (tab === "extract" && savedNames.has(f.name) ? null : (
                  <button key={f.name} type="button" className="btn btn--primary btn--sm" onClick={() => download(idx)}>
                    <Download size={14} /> {t("action.download")} {f.name}
                  </button>
                )))}
              </div>

              {result.notice && <p className="output-notice">{result.notice}</p>}

              {rows.length > 0 ? (
                <div className="preview preview--table card">
                  <table>
                    <thead>
                      <tr>
                        {tab === "extract" && <th style={{ width: 32 }}>Pick</th>}
                        <th>Entry</th>
                        <th>Size</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 120).map((r) => (
                        <tr key={r.name}>
                          {tab === "extract" && (
                            <td>
                              <input
                                type="checkbox"
                                checked={selected.includes(r.name)}
                                aria-label={`Select ${r.name}`}
                                onChange={() => toggleEntry(r.name)}
                              />
                            </td>
                          )}
                          <td style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</td>
                          <td className="tnum">{r.readable ?? (r.bytes ? formatBytes(r.bytes) : "—")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="preview preview--mixed">
                  {tab === "extract" ? (
                    <>
                      {entryError && <p className="output-error">{entryError}</p>}
                      {chosenEntries.map((e) => (
                        <div key={e.name} className="preview-file">
                          <span className="micro">FILE</span>
                          <span>{baseFileName(e.name)}</span>
                          <span className="muted tnum" style={{ marginLeft: "auto" }}>{formatBytes(e.data.length)}</span>
                          <button type="button" className="btn btn--quiet btn--sm" onClick={() => saveBlob(entryBlob(e), baseFileName(e.name))}>Save</button>
                        </div>
                      ))}
                    </>
                  ) : (result.files ?? []).map((f, idx) => (
                    <div key={f.name} className="preview-file">
                      <span className="micro">ZIP</span>
                      <span>{f.name}</span>
                      <span className="muted tnum" style={{ marginLeft: "auto" }}>{formatBytes(f.blob.size)}</span>
                      <button type="button" className="btn btn--quiet btn--sm" onClick={() => download(idx)}>Save</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="pane__placeholder">
              <span className="empty-glyph"><FileArchive size={20} /></span>
              <strong>Ready for archives</strong>
              <p className="muted">Choose Create, Browse, or Extract, drop files or a .zip, and click {actionLabel}.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(ZipToolSurface as FeatureSurface).managesOptions = true;
export default ZipToolSurface;
