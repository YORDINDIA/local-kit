// Custom surface for PDF Studio, Editor, Viewer and Organizer aliases.

import type { FeatureSurfaceProps } from "../../core/ui-contract";

const MODES = [
  ["studio", "Workspace"], ["editor", "Editor"], ["viewer", "Viewer"],
  ["organizer", "Organizer"], ["flatten", "Flatten form"],
] as const;

export default function PdfStudioSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const mode = String(opts.mode ?? "studio");
  const setOpt = (key: string, value: unknown) =>
    props.setInput({ options: { ...opts, mode, [key]: value } });
  const annotations = typeof opts.marks === "string" ? opts.marks : "";

  return (
    <section className="feature-surface pdf-studio-surface" aria-label="PDF studio">
      <header className="surface-head">
        <div>
          <h3>PDF workspace</h3>
          <p>Organize, annotate and stamp pages. All work stays in this browser.</p>
        </div>
        <div className="surface-actions">
          <button type="button" onClick={props.run} disabled={props.status === "running"}>Run</button>
          <button type="button" onClick={props.cancel} disabled={props.status !== "running"}>Cancel</button>
        </div>
      </header>

      <div className="surface-grid">
        <label>
          Workspace mode
          <select
            value={mode}
            onChange={(e) => props.setInput({ options: { ...opts, mode: e.target.value } })}
          >
            {MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>

        {mode === "organizer" && (
          <label>
            Page operation
            <select value={String(opts.op ?? "reorder")} onChange={(e) => setOpt("op", e.target.value)}>
              <option value="reorder">Reorder (comma-separated pages)</option>
              <option value="rotate">Rotate</option>
              <option value="delete">Delete</option>
              <option value="extract">Extract</option>
              <option value="crop">Crop</option>
            </select>
          </label>
        )}

        {mode === "editor" && (
          <>
            <label>
              Add text / note
              <input
                type="text"
                value={String(opts.text ?? "")}
                placeholder="Note text"
                onChange={(e) => setOpt("text", e.target.value)}
              />
            </label>
            <label>
              Watermark text
              <input
                type="text"
                value={String(opts.watermark ?? "")}
                placeholder="DRAFT"
                onChange={(e) => setOpt("watermark", e.target.value)}
              />
            </label>
          </>
        )}

        <label>
          Annotations (JSON array of {`{page,x,y,width,height,type,text}`})
          <textarea
            rows={6}
            value={annotations}
            placeholder={'[{"type":"highlight","page":1,"x":40,"y":600,"width":200,"height":14}]'}
            onChange={(e) => setOpt("marks", e.target.value)}
          />
        </label>

        <label>
          PDF files
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={(e) => props.setInput({ files: Array.from(e.target.files ?? []) })}
          />
        </label>
      </div>

      {props.status === "running" && <progress value={props.progress} max={100} />}
      {props.error && <p role="alert">{props.error}</p>}
      {props.result && (
        <div className="surface-result">
          <p>{props.result.notice ?? `Done. ${props.result.metadata?.pages ?? ""} page(s).`}</p>
          {(props.result.files ?? []).map((f, i) => (
            <button key={f.name} type="button" onClick={() => props.download(i)}>Download {f.name}</button>
          ))}
          {props.result.text && <button type="button" onClick={() => props.copy(props.result?.text)}>Copy result</button>}
        </div>
      )}
    </section>
  );
}
