// Custom surface for ZIP create, browse and extract.

import type { FeatureSurfaceProps } from "../../core/ui-contract";

export default function ZipToolSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const tab = String(opts.tab ?? "extract");
  const setOpt = (key: string, value: unknown) => props.setInput({ options: { ...opts, [key]: value } });
  const rows = (props.result?.json as Array<{ name: string; readable?: string }> | undefined) ?? [];

  return (
    <section className="feature-surface zip-tool-surface" aria-label="ZIP tool">
      <header className="surface-head">
        <div><h3>ZIP tool</h3><p>Create, browse and extract archives locally.</p></div>
        <div className="surface-actions">
          <button type="button" onClick={props.run} disabled={props.status === "running"}>Run</button>
          <button type="button" onClick={props.cancel} disabled={props.status !== "running"}>Cancel</button>
        </div>
      </header>

      <div className="surface-grid">
        <label>
          Mode
          <select value={tab} onChange={(e) => setOpt("tab", e.target.value)}>
            <option value="create">Create archive</option>
            <option value="browse">Browse archive</option>
            <option value="extract">Extract files</option>
          </select>
        </label>

        {tab === "create" && (
          <>
            <label>Archive name<input type="text" value={String(opts.archiveName ?? "archive")} onChange={(e) => setOpt("archiveName", e.target.value)} /></label>
            <label>
              Compression
              <select value={String(opts.compression ?? "balanced")} onChange={(e) => setOpt("compression", e.target.value)}>
                <option value="store">Store (none)</option>
                <option value="fast">Fast</option>
                <option value="balanced">Balanced</option>
                <option value="smallest">Smallest</option>
              </select>
            </label>
          </>
        )}

        <label>
          {tab === "create" ? "Files to add" : "ZIP file"}
          <input
            type="file"
            multiple={tab === "create"}
            onChange={(e) => props.setInput({ files: Array.from(e.target.files ?? []) })}
          />
        </label>
      </div>

      {props.status === "running" && <progress value={props.progress} max={100} />}
      {props.error && <p role="alert">{props.error}</p>}
      {props.result && (
        <div className="surface-result">
          {rows.length > 0 && (
            <table>
              <thead><tr><th>Entry</th><th>Size</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.readable ?? ""}</td></tr>)}</tbody>
            </table>
          )}
          {(props.result.files ?? []).map((f, i) => <button key={f.name} type="button" onClick={() => props.download(i)}>Download {f.name}</button>)}
        </div>
      )}
    </section>
  );
}
