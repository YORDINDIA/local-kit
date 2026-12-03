// Custom surface for secure PDF redaction.

import type { FeatureSurfaceProps } from "../../core/ui-contract";
import type { RedactRegion } from "./helpers/redact";

export default function PdfRedactSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const regions: RedactRegion[] = Array.isArray(opts.regions)
    ? opts.regions as RedactRegion[]
    : [];
  const setOpt = (key: string, value: unknown) => props.setInput({ options: { ...opts, [key]: value } });
  const addRegion = () => setOpt("regions", [
    ...regions,
    { page: 1, x: 40, y: 600, width: 200, height: 14 },
  ]);
  const update = (i: number, patch: Partial<RedactRegion>) =>
    setOpt("regions", regions.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <section className="feature-surface pdf-redact-surface" aria-label="PDF redaction">
      <header className="surface-head">
        <div><h3>Redact PDF</h3><p>Black out content, then rasterize so it is truly removed.</p></div>
        <div className="surface-actions">
          <button type="button" onClick={props.run} disabled={props.status === "running"}>Redact</button>
          <button type="button" onClick={props.cancel} disabled={props.status !== "running"}>Cancel</button>
        </div>
      </header>
      <div className="surface-grid">
        <label>PDF<input type="file" accept="application/pdf,.pdf" onChange={(e) => props.setInput({ files: Array.from(e.target.files ?? []) })} /></label>
        <label>Find text (comma-separated)<input type="text" value={String(opts.find ?? "")} placeholder="Jane Doe, 555-1234" onChange={(e) => setOpt("find", e.target.value)} /></label>
        <label>DPI<input type="number" min={72} max={300} value={Number(opts.dpi ?? 150)} onChange={(e) => setOpt("dpi", Number(e.target.value))} /></label>
      </div>
      <div className="surface-regions">
        <h4>Drawn regions</h4>
        <button type="button" onClick={addRegion}>Add region</button>
        {regions.map((r, i) => (
          <div key={i} className="region-row">
            <label>Page<input type="number" min={1} value={r.page} onChange={(e) => update(i, { page: Number(e.target.value) })} /></label>
            <label>x<input type="number" value={r.x} onChange={(e) => update(i, { x: Number(e.target.value) })} /></label>
            <label>y<input type="number" value={r.y} onChange={(e) => update(i, { y: Number(e.target.value) })} /></label>
            <label>w<input type="number" value={r.width} onChange={(e) => update(i, { width: Number(e.target.value) })} /></label>
            <label>h<input type="number" value={r.height} onChange={(e) => update(i, { height: Number(e.target.value) })} /></label>
            <button type="button" onClick={() => setOpt("regions", regions.filter((_, idx) => idx !== i))}>Remove</button>
          </div>
        ))}
      </div>
      {props.status === "running" && <progress value={props.progress} max={100} />}
      {props.error && <p role="alert">{props.error}</p>}
      {props.result && (
        <div className="surface-result">
          <p>{props.result.notice}</p>
          {(props.result.files ?? []).map((f, i) => <button key={f.name} type="button" onClick={() => props.download(i)}>Download {f.name}</button>)}
        </div>
      )}
    </section>
  );
}
