import { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import { Download, EyeOff, FileText, Plus, Sparkles, Square, Trash2, Upload, X } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { inspectPdf, renderPages, type PdfPageInfo } from "./helpers/pdfjs";
import type { RedactRegion } from "./helpers/redact";

interface RenderedPreview {
  page: number;
  url: string;
  width: number;
  height: number;
}

async function createSampleRedactPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  page.drawText("CONFIDENTIAL RECORD", { x: 48, y: 770, size: 18, font: bold, color: rgb(0.1, 0.1, 0.1) });
  page.drawText("Name: Jane Doe", { x: 48, y: 720, size: 13, font, color: rgb(0.15, 0.15, 0.15) });
  page.drawText("Phone: 555-1234", { x: 48, y: 695, size: 13, font, color: rgb(0.15, 0.15, 0.15) });
  page.drawText("Account: ACCT-90821-PRIVATE", { x: 48, y: 670, size: 13, font, color: rgb(0.15, 0.15, 0.15) });
  page.drawText("Drag across any line above or search terms like 'Jane Doe' to permanently redact.", { x: 48, y: 620, size: 11, font, color: rgb(0.4, 0.4, 0.4) });
  const bytes = await doc.save();
  return new File([bytes as BlobPart], "sample-confidential.pdf", { type: "application/pdf" });
}

function PdfRedactSurface({ input, result, status, progress, error, setInput, run, cancel, download }: FeatureSurfaceProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const opts = (input.options ?? {}) as Record<string, unknown>;
  const regions: RedactRegion[] = Array.isArray(opts.regions) ? (opts.regions as RedactRegion[]) : [];
  const primaryFile = input.files?.[0];

  const [pages, setPages] = useState<RenderedPreview[]>([]);
  const [pageInfos, setPageInfos] = useState<PdfPageInfo[]>([]);
  const [activePage, setActivePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dragBox, setDragBox] = useState<{ startX: number; startY: number; curX: number; curY: number } | null>(null);

  const setOpt = (key: string, value: unknown) => setInput({ options: { ...opts, [key]: value } });

  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    if (!primaryFile) {
      setPages([]);
      setPageInfos([]);
      return;
    }
    setLoading(true);
    void (async () => {
      try {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        if (controller.signal.aborted) return;
        const info = await inspectPdf(bytes, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setPageInfos(info.pageInfo);
        setActivePage(1);
        const maxPages = Math.min(info.pages, 20);
        const rendered = await renderPages(bytes, {
          scale: 1.2,
          format: "jpeg",
          quality: 0.85,
          pages: Array.from({ length: maxPages }, (_, i) => i + 1),
        }, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setPages(rendered.map((r) => {
          const url = URL.createObjectURL(r.blob);
          urls.push(url);
          return { page: r.page, url, width: r.width, height: r.height };
        }));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => {
      controller.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [primaryFile]);

  const resultPdfUrl = useMemo(() => {
    const file = result?.files?.[0];
    return file ? URL.createObjectURL(file.blob) : "";
  }, [result]);

  useEffect(() => () => { if (resultPdfUrl) URL.revokeObjectURL(resultPdfUrl); }, [resultPdfUrl]);

  const currentPageImg = pages.find((p) => p.page === activePage);
  const currentInfo = pageInfos.find((p) => p.page === activePage) ?? { width: 595, height: 842, page: activePage, rotation: 0, label: String(activePage) };

  const relativePoint = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const finishDraw = () => {
    if (!dragBox) return;
    const minX = Math.min(dragBox.startX, dragBox.curX);
    const maxX = Math.max(dragBox.startX, dragBox.curX);
    const minY = Math.min(dragBox.startY, dragBox.curY);
    const maxY = Math.max(dragBox.startY, dragBox.curY);
    setDragBox(null);
    if (maxX - minX < 0.015 || maxY - minY < 0.015) return;
    const nextRegion: RedactRegion = {
      page: activePage,
      x: Math.round(minX * currentInfo.width),
      y: Math.round((1 - maxY) * currentInfo.height),
      width: Math.max(4, Math.round((maxX - minX) * currentInfo.width)),
      height: Math.max(4, Math.round((maxY - minY) * currentInfo.height)),
    };
    setOpt("regions", [...regions, nextRegion]);
  };

  const pageRegions = regions
    .map((r, index) => ({ r, index }))
    .filter(({ r }) => r.page === activePage);

  return (
    <section className="feature-surface pdf-redact-surface" aria-label="PDF redaction studio">
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        aria-label="Choose PDF to redact"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setInput({ files: [f] });
          e.target.value = "";
        }}
      />

      <div className="pane" style={{ minHeight: "auto", padding: "12px 16px" }}>
        <div className="pane__actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> {primaryFile ? "Replace PDF" : "Choose PDF"}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => void createSampleRedactPdf().then((f) => setInput({ files: [f] }))}>
            <Sparkles size={14} /> Sample PDF
          </button>
          <span className="chip tnum">{regions.length} drawn box{regions.length === 1 ? "" : "es"}</span>
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8 }}>
            {status === "running" ? (
              <button type="button" className="btn btn--quiet btn--sm" onClick={cancel}>
                <Square size={14} /> Cancel
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={!primaryFile || (!regions.length && !String(opts.find ?? "").trim())}
                onClick={run}
              >
                <EyeOff size={14} /> Redact PDF
              </button>
            )}
          </span>
        </div>
      </div>

      {!primaryFile ? (
        <div
          className="dropzone card"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) setInput({ files: [f] });
          }}
        >
          <FileText size={24} />
          <strong>Drop a PDF to redact</strong>
          <span className="muted">Draw blackout boxes directly on rendered pages or search terms. Pages are rasterized so removed text cannot be recovered.</span>
          <div className="dropzone__actions">
            <button type="button" className="btn btn--primary btn--sm" onClick={() => fileRef.current?.click()}>Choose PDF</button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => void createSampleRedactPdf().then((f) => setInput({ files: [f] }))}>Load sample PDF</button>
          </div>
        </div>
      ) : (
        <div className="surface-grid">
          {/* Interactive Page Canvas */}
          <div className="pane" style={{ minHeight: 480 }}>
            <div className="pane__head">
              <div>
                <span className="micro">Draw boxes on page {activePage}</span>
                <strong>{primaryFile.name}</strong>
              </div>
              {pageInfos.length > 1 && (
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {pageInfos.slice(0, 10).map((p) => (
                    <button key={p.page} type="button" className={`chip${activePage === p.page ? " is-active" : ""}`}
                      onClick={() => setActivePage(p.page)}>
                      {p.page}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading && <p className="micro">Rendering PDF pages…</p>}

            {currentPageImg && (
              <div className="feature-surface__stage" style={{ padding: 14 }}>
                <div
                  ref={stageRef}
                  style={{ position: "relative", display: "inline-block", cursor: "crosshair", userSelect: "none", touchAction: "none" }}
                  onPointerDown={(e) => {
                    const pt = relativePoint(e.clientX, e.clientY);
                    setDragBox({ startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y });
                  }}
                  onPointerMove={(e) => {
                    if (!dragBox) return;
                    const pt = relativePoint(e.clientX, e.clientY);
                    setDragBox((d) => (d ? { ...d, curX: pt.x, curY: pt.y } : null));
                  }}
                  onPointerUp={finishDraw}
                  onPointerLeave={() => { if (dragBox) finishDraw(); }}
                >
                  <img
                    src={currentPageImg.url}
                    alt={`Page ${activePage}`}
                    draggable={false}
                    style={{ maxHeight: "56vh", width: "auto", borderRadius: 4, pointerEvents: "none" }}
                  />
                  {pageRegions.map(({ r, index }) => {
                    const left = (r.x / currentInfo.width) * 100;
                    const top = ((currentInfo.height - (r.y + r.height)) / currentInfo.height) * 100;
                    const width = (r.width / currentInfo.width) * 100;
                    const height = (r.height / currentInfo.height) * 100;
                    return (
                      <div
                        key={index}
                        title={`Region #${index + 1}`}
                        style={{
                          position: "absolute",
                          left: `${left}%`,
                          top: `${top}%`,
                          width: `${width}%`,
                          height: `${height}%`,
                          background: "rgba(17, 17, 17, 0.85)",
                          border: "2px solid var(--accent)",
                          pointerEvents: "none",
                        }}
                      />
                    );
                  })}
                  {dragBox && (
                    <div
                      style={{
                        position: "absolute",
                        left: `${Math.min(dragBox.startX, dragBox.curX) * 100}%`,
                        top: `${Math.min(dragBox.startY, dragBox.curY) * 100}%`,
                        width: `${Math.abs(dragBox.curX - dragBox.startX) * 100}%`,
                        height: `${Math.abs(dragBox.curY - dragBox.startY) * 100}%`,
                        background: "rgba(255, 90, 31, 0.3)",
                        border: "2px dashed var(--accent)",
                        pointerEvents: "none",
                      }}
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right: Search Terms + Region List + Output */}
          <div className="pane pane--output" style={{ minHeight: 480, gap: 14 }}>
            <div className="pane__head" style={{ marginBottom: 0 }}>
              <div>
                <span className="micro">Redaction rules</span>
                <strong>Search terms &amp; boxes</strong>
              </div>
              {regions.length > 0 && (
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setOpt("regions", [])}>
                  <X size={13} /> Clear boxes
                </button>
              )}
            </div>

            <label className="option-field">
              <span className="option-label">Find &amp; redact text (comma-separated)</span>
              <input
                type="text"
                className="field"
                value={String(opts.find ?? "")}
                placeholder="Jane Doe, 555-1234"
                onChange={(e) => setOpt("find", e.target.value)}
              />
            </label>

            <label className="option-field">
              <span className="option-label">Rasterization DPI</span>
              <select className="field" value={Number(opts.dpi ?? 150)} onChange={(e) => setOpt("dpi", Number(e.target.value))}>
                <option value={96}>96 DPI (Fast, compact)</option>
                <option value={150}>150 DPI (Balanced)</option>
                <option value={220}>220 DPI (Crisp text)</option>
                <option value={300}>300 DPI (Print quality)</option>
              </select>
            </label>

            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="micro">Drawn regions ({regions.length})</span>
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  onClick={() => setOpt("regions", [...regions, { page: activePage, x: 48, y: 690, width: 180, height: 18 }])}
                >
                  <Plus size={13} /> Add box
                </button>
              </div>
              {regions.length > 0 && (
                <ul className="file-list" style={{ marginTop: 0, maxHeight: 160, overflow: "auto" }}>
                  {regions.map((r, i) => (
                    <li key={i}>
                      <span className="file-list__ext micro">P.{r.page}</span>
                      <span className="tnum">x:{r.x} y:{r.y} ({r.width}×{r.height})</span>
                      <button type="button" className="btn btn--quiet btn--sm" style={{ minHeight: 24, padding: "0 8px", marginLeft: "auto" }}
                        onClick={() => setOpt("regions", regions.filter((_, idx) => idx !== i))}>
                        <Trash2 size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {status === "running" && (
              <div className="workspace-progress">
                <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max(8, progress)}%` }} /></div>
                <span className="micro tnum">{Math.round(progress)}% rasterizing &amp; blacking out</span>
              </div>
            )}

            {error && (
              <div className="output-error card">
                <strong>Redaction failed</strong>
                <p className="muted">{error}</p>
              </div>
            )}

            {result && (
              <div style={{ display: "grid", gap: 10 }}>
                {result.notice && <p className="output-notice">{result.notice}</p>}
                <div className="output-actions" style={{ marginBottom: 0 }}>
                  {(result.files ?? []).map((f, i) => (
                    <button key={f.name} type="button" className="btn btn--primary btn--sm" onClick={() => download(i)}>
                      <Download size={14} /> Download {f.name}
                    </button>
                  ))}
                </div>
                {resultPdfUrl && (
                  <iframe className="preview preview--frame" title="Redacted PDF preview" src={resultPdfUrl} style={{ height: 220 }} />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

(PdfRedactSurface as FeatureSurface).managesOptions = true;
export default PdfRedactSurface;
