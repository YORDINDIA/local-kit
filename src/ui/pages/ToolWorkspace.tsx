import {
  useCallback, useEffect, useMemo, useRef, useState,
  type ChangeEvent, type Dispatch, type ReactNode, type RefObject, type SetStateAction,
} from "react";
import DOMPurify from "dompurify";
import {
  ArrowLeft, ArrowUpRight, Check, ChevronDown, ClipboardPaste, Copy, Download,
  FileUp, FolderUp, Layers, LockKeyhole, Play, RotateCcw, Sparkles, Square, Upload, X,
} from "lucide-react";
import { runTool } from "../../core/runner";
import { getSurface, surfaceManagesOptions, type FeatureSurface, type FeatureSurfaceProps, type ToolStatus } from "../../core/ui-contract";
import type {
  ExportFormat, OptionSpec, PreviewKind, ToolResult, ToolSpec,
} from "../../core/types";
import { registry, storage } from "../lib/bridge";
import { categoryVisual, toolIcon } from "../lib/categoryMeta";
import { useApp } from "../lib/context";
import { bytes, fileExtension, filenameBase } from "../lib/format";
import { AccentHeading, StatusPulse } from "../components/Primitives";

function defaults(spec: ToolSpec): Record<string, unknown> {
  return {
    ...Object.fromEntries((spec.options ?? []).map((option) => [
      option.key,
      option.default ?? (option.type === "multiselect" ? [] : option.type === "boolean" ? false : ""),
    ])),
    ...(spec.preset ?? {}),
  };
}

const EXTENSIONS: Partial<Record<ExportFormat, string>> = {
  txt: "txt", json: "json", csv: "csv", html: "html", md: "md", svg: "svg",
  png: "png", jpeg: "jpg", webp: "webp", avif: "avif", gif: "gif", ico: "ico",
  pdf: "pdf", zip: "zip", wav: "wav", webm: "webm", mp4: "mp4", blob: "bin",
};

export function ToolWorkspace({ spec }: { spec: ToolSpec }) {
  const { locale, effectiveTheme, favorites, toggleFavorite, navigate, openTool, handoff, setHandoff, t, prefs, setPrefs } = useApp();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<Record<string, unknown>>(() => defaults(spec));
  const [status, setStatus] = useState<ToolStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ToolResult | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"text" | "files">("text");
  const abortRef = useRef<AbortController | null>(null);
  const runRef = useRef<() => void>(() => undefined);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const relatedRef = useRef<HTMLDivElement>(null);
  const consumed = useRef<string | null>(null);

  useEffect(() => {
    setText(""); setFiles([]); setOptions(defaults(spec)); setStatus("idle");
    setResult(null); setError(null); setProgress(0); setElapsed(0); setMenuOpen(false); setRelatedOpen(false);
  }, [spec.id]);

  const previousSpec = useRef(spec);
  useEffect(() => {
    const old = previousSpec.current;
    if (old.id !== spec.id) { previousSpec.current = spec; return; }
    const oldDefaults = defaults(old);
    const newDefaults = defaults(spec);
    setOptions((current) => {
      const next = { ...current };
      for (const [key, value] of Object.entries(newDefaults)) {
        const unchanged = !(key in next) || JSON.stringify(next[key]) === JSON.stringify(oldDefaults[key]);
        if (unchanged) next[key] = value;
      }
      return next;
    });
    previousSpec.current = spec;
  }, [spec]);

  useEffect(() => {
    if (!relatedOpen) return;
    const onDown = (event: PointerEvent) => {
      if (relatedRef.current && !relatedRef.current.contains(event.target as Node)) setRelatedOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); setRelatedOpen(false); }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [relatedOpen]);

  useEffect(() => {
    if (!handoff || consumed.current === handoff.at.toString()) return;
    consumed.current = handoff.at.toString();
    if (spec.input === "text" && (handoff.files?.length || handoff.text)) {
      setActiveTab("text");
      if (handoff.text) setText(handoff.text);
      const textFile = handoff.files?.find((file) =>
        file.type.startsWith("text/") || /\.(txt|md|csv|tsv|json|jsonl|ya?ml|js|jsx|ts|tsx|py|css|html|xml|log)$/i.test(file.name));
      if (textFile) void textFile.text().then((content) => { if (content) setText(content); }).catch(() => undefined);
    } else if (handoff.files?.length) { setFiles(handoff.files); setActiveTab("files"); }
    else if (handoff.text) { setText(handoff.text); setActiveTab("text"); }
    setHandoff(null);
  }, [handoff, setHandoff, spec.input]);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const pasted = event.clipboardData?.getData("text/plain");
      if (pasted) { setText(pasted); setActiveTab("text"); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    const onPasteNow = async (event: Event) => {
      event.preventDefault();
      try {
        const pasted = await navigator.clipboard.readText();
        if (pasted) { setText(pasted); setActiveTab("text"); }
      } catch { /* clipboard permission denied */ }
    };
    window.addEventListener("lk:paste-now", onPasteNow);
    return () => window.removeEventListener("lk:paste-now", onPasteNow);
  }, []);

  useEffect(() => {
    const onOpen = () => {
      const hasFiles = ["file", "files", "folder", "camera", "microphone", "screen", "mixed"].includes(spec.input);
      if (!hasFiles) {
        document.querySelector<HTMLTextAreaElement>(".tool-textarea")?.focus();
        return;
      }
      setActiveTab("files");
      fileRef.current?.click();
    };
    const onRun = () => runRef.current();
    window.addEventListener("lk:open-file", onOpen);
    window.addEventListener("lk:run-tool", onRun);
    return () => {
      window.removeEventListener("lk:open-file", onOpen);
      window.removeEventListener("lk:run-tool", onRun);
    };
  }, [spec.input]);

  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const run = useCallback(async () => {
    if (status === "running") return;
    const controller = new AbortController();
    abortRef.current = controller;
    const started = performance.now();
    setStatus("running"); setError(null); setProgress(0); setProgressLabel(""); setResult(null); setCopied(false);
    try {
      const output = await runTool(spec, {
        text: text || undefined,
        files: files.length ? files : undefined,
        options,
        locale,
      }, {
        signal: controller.signal,
        onProgress: (value, label) => {
          if (controller.signal.aborted) return;
          setProgress(Math.max(0, Math.min(100, value <= 1 ? value * 100 : value)));
          if (label) setProgressLabel(label);
        },
      });
      if (controller.signal.aborted) return;
      setResult(output);
      setProgress(100);
      setElapsed(Math.round(performance.now() - started));
      setStatus("done");
      void storage.pushRecentTool(spec.id);
    } catch (caught) {
      if (controller.signal.aborted || (caught instanceof DOMException && caught.name === "AbortError")) {
        setStatus("idle");
        setProgressLabel(t("status.cancelled"));
        return;
      }
      const message = caught instanceof Error ? caught.message : "The local runner could not complete.";
      setError(message.includes("No implementation registered")
        ? `${spec.name} is listed in the catalog, but its local runner is not loaded in this build. Try another tool or reload the app.`
        : message);
      setStatus("error");
      setElapsed(Math.round(performance.now() - started));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [status, spec, text, files, options, locale, t]);

  useEffect(() => { runRef.current = () => void run(); }, [run]);

  const cancel = () => { abortRef.current?.abort(); setStatus("idle"); setProgress(0); setProgressLabel(t("status.cancelled")); };

  const copy = useCallback(async (value?: string) => {
    const content = value ?? result?.text ?? (result?.json !== undefined ? JSON.stringify(result.json, null, 2) : result?.html ?? "");
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setError("Clipboard access was blocked. Select the output and copy it manually."); }
  }, [result]);

  const download = useCallback((fileIndex?: number, format?: ExportFormat) => {
    const chosen = fileIndex !== undefined ? result?.files?.[fileIndex] : undefined;
    const blob = chosen?.blob ?? new Blob([result?.text ?? (result?.json !== undefined ? JSON.stringify(result.json, null, 2) : "")], { type: "text/plain;charset=utf-8" });
    const extension = format ? EXTENSIONS[format] ?? format : chosen ? fileExtension(chosen.name).toLowerCase() : "txt";
    const name = chosen ? `${filenameBase(chosen.name)}.${extension}` : `${spec.id}.${extension}`;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name;
    document.body.append(anchor); anchor.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); anchor.remove(); }, 1000);
    setMenuOpen(false);
    if (format) void setPrefs({ exportFormats: { ...prefs.exportFormats, [spec.id]: format } });
  }, [result, spec.id, prefs.exportFormats, setPrefs]);

  const category = registry().CATEGORY_META.find((item) => item.id === spec.category);
  const visual = categoryVisual(spec.category);
  const eyebrowColor = effectiveTheme === "dark" ? visual.darkAccent : visual.accent;
  const related = useMemo(() => registry().toolsForCategory(spec.category).filter((tool) => tool.id !== spec.id).slice(0, 6), [spec]);
  const favorite = favorites.includes(spec.id);
  const surface = getSurface(spec.impl);
  const managesOptions = surfaceManagesOptions(surface);
  const surfaceProps: FeatureSurfaceProps = { spec, input: { text: text || undefined, files: files.length ? files : undefined, options }, result, status, progress, error, setInput: (patch) => {
    if (patch.text !== undefined) setText(patch.text);
    if (patch.files !== undefined) setFiles(patch.files);
    if (patch.options !== undefined) setOptions((current) => ({ ...current, ...patch.options }));
  }, run, cancel, download, copy };

  const howToSteps = useMemo(() => {
    const step1 = spec.input === "none"
      ? `Open ${spec.name} and review the default configuration.`
      : spec.input === "text"
        ? "Type or paste your text directly into the input pane."
        : `Drop ${spec.input === "folder" ? "a folder" : "your file(s)"} into the input dropzone, or press ⌘O to browse.`;
    const step2 = managesOptions || (spec.options?.length ?? 0) === 0
      ? "Adjust any controls inside the workbench if needed."
      : "Adjust the controls in the options panel on the right.";
    const step3 = `Click ${t("action.run")} (or press ⌘↵) and copy or download the result locally.`;
    return [step1, step2, step3];
  }, [spec.name, spec.input, spec.options, managesOptions, t]);

  return (
    <>
      <section className="tool-hero">
        <button className="back-link" onClick={() => navigate(`/${spec.category}`)}><ArrowLeft className="icon-flip" size={15} /> {category?.label ?? t("common.tools")}</button>
        <div className="tool-hero__row">
          <div>
            <p className="micro" style={{ color: eyebrowColor }}>{category?.label ?? spec.category} / local tool</p>
            <AccentHeading as="h1">{spec.name}</AccentHeading>
            <p className="lede">{spec.description}</p>
            <div className="tool-hero__meta">
              <span className="pulse-dot" /> Runs locally in this browser <span>·</span> {spec.input === "none" ? t("tool.noInputRequired") : `Accepts ${spec.input}`}
            </div>
          </div>
          <div className="tool-hero__side">
            <div className="tool-hero__actions">
              <button className={`btn btn--quiet${favorite ? " is-favorite" : ""}`} onClick={() => toggleFavorite(spec.id)} aria-pressed={favorite}>
                {favorite ? <Check size={15} /> : <Sparkles size={15} />} {favorite ? t("tool.savedTool") : t("tool.saveTool")}
              </button>
              <span className="local-chip"><LockKeyhole size={13} /> {t("status.local")}</span>
            </div>
            {related.length > 0 && (
              <div className="related-popover" ref={relatedRef}>
                <button
                  className="btn btn--quiet btn--sm"
                  onClick={() => setRelatedOpen((open) => !open)}
                  aria-expanded={relatedOpen}
                  aria-haspopup="dialog"
                >
                  <Layers size={14} /> {t("tool.related")} <ChevronDown size={13} />
                </button>
                {relatedOpen && (
                  <div className="menu-popover menu-popover--wide related-popover__panel" role="dialog" aria-label={t("tool.related")}>
                    <p className="menu-popover__title">You may also need</p>
                    <div className="menu-popover__list">
                      {related.map((tool) => {
                        const Icon = toolIcon(tool);
                        return (
                          <button
                            key={tool.id}
                            className="menu-popover__item"
                            onClick={() => { setRelatedOpen(false); openTool(tool.id); }}
                          >
                            <Icon size={14} />
                            <span>{tool.name}</span>
                            <ArrowUpRight className="icon-flip" size={13} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="related-popover__foot">
                      <button className="link" onClick={() => { setRelatedOpen(false); navigate(`/${spec.category}`); }}>
                        All {category?.label ?? spec.category} tools <ArrowUpRight className="icon-flip" size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={`workspace${managesOptions ? " workspace--full" : ""}`}>
        <div className="workspace__main">
          {surface ? (
            <div className="custom-surface card graph-paper"><SurfaceRenderer surface={surface} props={surfaceProps} /></div>
          ) : (
            <GenericToolSurface
              spec={spec} text={text} setText={setText} files={files} setFiles={setFiles}
              activeTab={activeTab} setActiveTab={setActiveTab} fileRef={fileRef} folderRef={folderRef}
              status={status} progress={progress} progressLabel={progressLabel} result={result}
              error={error} copied={copied} menuOpen={setMenuOpen} menuIsOpen={menuOpen}
              run={run} cancel={cancel} copy={copy} download={download} t={t}
            />
          )}
        </div>
        {!managesOptions && (
          <aside className="workspace__side">
            <OptionsPanel spec={spec} options={options} setOptions={setOptions} t={t} />
          </aside>
        )}
      </section>

      <div className="tool-status" role="status" aria-live="polite" data-qa="tool-status">
        <span className="tool-status__state">
          <StatusPulse once={status === "done"} label={t("status.local")} />
          {status === "running" ? t("status.running") : status === "done" ? t("status.done") : status === "error" ? t("status.error") : t("status.ready")}
        </span>
        {progressLabel && <span>{progressLabel}</span>}
        {elapsed > 0 && <span className="tnum">{elapsed} ms</span>}
        <span className="tool-status__spacer" />
        <span className="micro">{t("tool.processedInTab")}</span>
      </div>

      {related.length > 0 && (
        <section className="section section--tight">
          <div className="section-head">
            <AccentHeading as="h2">{t("tool.related")}</AccentHeading>
            <button className="link" onClick={() => navigate(`/${spec.category}`)}>All {category?.label ?? spec.category} tools <ArrowUpRight className="icon-flip" size={13} /></button>
          </div>
          <div className="related-grid">
            {related.map((tool) => (
              <button key={tool.id} className="related-item card card--lift" data-qa="card-lift" onClick={() => openTool(tool.id)}>
                <strong>{tool.name}</strong><span className="muted">{tool.description}</span><ArrowUpRight className="icon-flip" size={14} />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="section tool-notes card graph-paper">
        <div>
          <AccentHeading as="h2">{t("tool.howTo")}</AccentHeading>
          <p className="prose">{spec.name} — {t("tool.howItWorksBody")}</p>
          <ol className="how-to-steps">
            {howToSteps.map((step, index) => (
              <li key={step}>
                <span className="how-to-steps__num micro tnum">{String(index + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {spec.keywords.length > 0 && (
            <div className="keyword-chips" aria-label="Keywords">
              {spec.keywords.slice(0, 8).map((kw) => (
                <span className="tag" key={kw}>{kw}</span>
              ))}
            </div>
          )}
        </div>
        <div>
          <AccentHeading as="h2">{t("tool.goodToKnow")}</AccentHeading>
          <details className="faq"><summary>{t("tool.faqWhereTitle")}<ChevronDown size={15} /></summary><p>{t("tool.faqWhereBody")}</p></details>
          <details className="faq"><summary>{t("tool.faqCancelTitle")}<ChevronDown size={15} /></summary><p>{t("tool.faqCancelBody")}</p></details>
          <details className="faq"><summary>{t("tool.faqKeepTitle")}<ChevronDown size={15} /></summary><p>{t("tool.faqKeepBody")}</p></details>
        </div>
      </section>
    </>
  );
}

function SurfaceRenderer({ surface: Surface, props }: { surface: FeatureSurface; props: FeatureSurfaceProps }) {
  return <Surface {...props} />;
}

interface GenericProps {
  spec: ToolSpec;
  text: string;
  setText: (value: string) => void;
  files: File[];
  setFiles: (value: File[]) => void;
  activeTab: "text" | "files";
  setActiveTab: (value: "text" | "files") => void;
  fileRef: RefObject<HTMLInputElement | null>;
  folderRef: RefObject<HTMLInputElement | null>;
  status: ToolStatus;
  progress: number;
  progressLabel: string;
  result: ToolResult | null;
  error: string | null;
  copied: boolean;
  menuOpen: (open: boolean) => void;
  menuIsOpen: boolean;
  run: () => void;
  cancel: () => void;
  copy: (value?: string) => void;
  download: (index?: number, format?: ExportFormat) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

function GenericToolSurface(props: GenericProps) {
  const {
    spec, text, setText, files, setFiles, activeTab, setActiveTab, fileRef, folderRef,
    status, progress, progressLabel, result, error, copied, menuOpen, menuIsOpen, run, cancel,
    copy, download, t,
  } = props;
  const exportRef = useRef<HTMLDivElement>(null);
  const needsInput = spec.input !== "none";
  const canFiles = ["file", "files", "folder", "camera", "microphone", "screen", "mixed"].includes(spec.input);
  const canText = ["text", "file", "files", "folder", "camera", "microphone", "screen"].includes(spec.input);
  const multiple = spec.multiple || spec.input === "files" || spec.input === "folder";

  useEffect(() => {
    if (!menuIsOpen) return;
    const onDown = (event: PointerEvent) => {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) menuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); menuOpen(false); }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [menuIsOpen, menuOpen]);

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(event.target.files ?? []);
    if (incoming.length) setFiles(multiple ? [...files, ...incoming] : incoming.slice(0, 1));
    event.target.value = "";
  };

  return (
    <div className="generic-surface">
      <div className="pane pane--input">
        <input ref={fileRef} type="file" multiple={multiple} className="sr-only" onChange={addFiles} aria-label="Choose files" data-qa="tool-file-input" />
        <input ref={folderRef} type="file" multiple className="sr-only" {...{ webkitdirectory: "" }} onChange={addFiles} aria-label="Choose folder" />
        <div className="pane__head">
          <div><span className="micro">{t("tool.input")}</span><strong>{spec.input === "none" ? t("tool.readyToRun") : t("tool.input")}</strong></div>
          <span className="pulse-dot" />
        </div>
        {!needsInput ? (
          <div className="pane__placeholder"><Sparkles size={22} /><strong>{t("tool.noInputNeeded")}</strong><p className="muted">{t("tool.noInputDetail")}</p></div>
        ) : (
          <>
            <div className="pane__tabs" role="tablist" aria-label="Input type">
              {canText && <button role="tab" data-qa="tool-tab-text" aria-selected={activeTab === "text"} className={activeTab === "text" ? "is-active" : ""} onClick={() => setActiveTab("text")}>{t("tool.textTab")}</button>}
              {canFiles && <button role="tab" data-qa="tool-tab-files" aria-selected={activeTab === "files"} className={activeTab === "files" ? "is-active" : ""} onClick={() => setActiveTab("files")}>{t("tool.files")}{files.length ? ` (${files.length})` : ""}</button>}
            </div>
            {activeTab === "text" && canText ? (
              <textarea
                className="field tool-textarea" data-qa="tool-input"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Type, paste, or press ⌘V anywhere on this page…"
                spellCheck={false}
                aria-label="Text input"
              />
            ) : (
              <div className="dropzone card"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); const incoming = Array.from(event.dataTransfer.files); if (incoming.length) setFiles(multiple ? [...files, ...incoming] : incoming.slice(0, 1)); }}
              >
                <Upload size={22} />
                <strong>{files.length ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : t("action.dropFiles")}</strong>
                <span className="muted">Drop here, or choose below. Files stay in this tab.</span>
                <div className="dropzone__actions">
                  <button className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}><FileUp size={14} /> {t("tool.files")}</button>
                  {(multiple || spec.input === "folder") && <button className="btn btn--quiet btn--sm" onClick={() => folderRef.current?.click()}><FolderUp size={14} /> Folder</button>}
                  {files.length > 0 && <button className="btn btn--quiet btn--sm" onClick={() => setFiles([])}><X size={14} /> {t("action.clear")}</button>}
                </div>
                {files.length > 0 && (
                  <ul className="file-list">
                    {files.slice(0, 6).map((file, index) => (
                      <li key={`${file.name}-${index}`}><span className="file-list__ext micro">{fileExtension(file.name)}</span><span>{file.name}</span><span className="muted tnum">{bytes(file.size)}</span></li>
                    ))}
                    {files.length > 6 && <li className="muted">+{files.length - 6} more</li>}
                  </ul>
                )}
              </div>
            )}
            <button className="link btn btn--sm" onClick={() => window.dispatchEvent(new Event("lk:paste"))}><ClipboardPaste size={13} /> {t("tool.pasteClipboard")}</button>
          </>
        )}
        <div className="pane__actions">
          {status === "running" ? (
            <button className="btn btn--quiet" onClick={cancel}><Square size={14} /> {t("action.cancel")}</button>
          ) : (
            <button className="btn btn--primary" data-qa="tool-run" onClick={run}><Play size={15} /> {t("action.run")}</button>
          )}
          <span className="micro"><kbd>⌘</kbd><kbd>↵</kbd> {t("tool.runShortcut")}</span>
          {(status === "done" || files.length > 0 || text) && <button className="icon-btn" onClick={() => { setText(""); setFiles([]); }} aria-label={t("tool.resetInput")} title={t("tool.resetInput")}><RotateCcw size={15} /></button>}
        </div>
        {status === "running" && (
          <div className="workspace-progress">
            <div className="progress-track"><div className={`progress-fill${progress <= 0 ? " is-indeterminate" : ""}`} style={{ width: `${Math.max(progress, 4)}%` }} /></div>
            <span className="micro tnum">{progress > 0 ? `${Math.round(progress)}%` : t("tool.working")}{progressLabel ? ` · ${progressLabel}` : ""}</span>
          </div>
        )}
      </div>

      <div className="pane pane--output" aria-live="polite" data-qa="tool-output">
        <div className="pane__head">
          <div><span className="micro">{t("tool.output")}</span><strong>{status === "done" ? t("tool.outputReady") : status === "error" ? t("tool.outputError") : t("tool.outputWaiting")}</strong></div>
          {status === "done" && (
            <div className="export-menu" data-qa="tool-export" ref={exportRef}>
              <button
                className="btn btn--quiet btn--sm"
                onClick={() => menuOpen(!menuIsOpen)}
                aria-expanded={menuIsOpen}
                aria-haspopup="menu"
              >
                <Download size={14} /> {t("action.download")} <ChevronDown size={13} />
              </button>
              {menuIsOpen && (
                <div className="menu-popover" role="menu">
                  {result?.files?.map((file, index) => (
                    <button key={`${file.name}-${index}`} className="menu-popover__item" role="menuitem" data-qa="tool-export-item" data-format={fileExtension(file.name).toLowerCase()} onClick={() => download(index)}>{file.name}<span>{bytes(file.blob.size)}</span></button>
                  ))}
                  {(spec.exports ?? ["txt"]).map((format) => (
                    <button key={format} className="menu-popover__item" role="menuitem" data-qa="tool-export-item" data-format={format} onClick={() => download(undefined, format)}>{format.toUpperCase()}<span>{t("action.save")}</span></button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        {status === "error" ? (
          <div className="output-error card" data-qa="tool-error"><strong>{t("tool.outputRunnerStopped")}</strong><p className="muted">{error}</p><button className="btn btn--quiet btn--sm" onClick={run}>{t("action.tryAgain")} <RotateCcw size={13} /></button></div>
        ) : status === "done" ? (
          <>
            <div className="output-actions" data-qa="tool-output-actions">
              <button className="btn btn--quiet btn--sm" onClick={() => void copy()}><Copy size={14} /> {copied ? t("tool.copied") : t("action.copy")}</button>
              <button className="btn btn--primary btn--sm" onClick={() => download(0)}><Download size={14} /> {t("action.download")}</button>
            </div>
            {result?.notice && <p className="output-notice">{result.notice}</p>}
            <Preview spec={spec} result={result} />
            {result?.metadata && Object.keys(result.metadata).length > 0 && (
              <dl className="metadata-grid" data-qa="tool-metadata">
                {Object.entries(result.metadata).slice(0, 8).map(([key, value]) => <div key={key}><dt className="micro">{key.replace(/([A-Z])/g, " $1")}</dt><dd className="tnum">{String(value)}</dd></div>)}
              </dl>
            )}
          </>
        ) : (
          <div className="pane__placeholder"><span className="empty-glyph"><Sparkles size={20} /></span><strong>{status === "running" ? t("tool.working") : t("status.empty")}</strong><p className="muted">{status === "running" ? progressLabel || "The tool is processing your input." : "Set your input, then run the tool. The result appears here."}</p></div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- options ---------------------------------- */

function OptionsPanel({ spec, options, setOptions, t }: { spec: ToolSpec; options: Record<string, unknown>; setOptions: Dispatch<SetStateAction<Record<string, unknown>>>; t: (key: string) => string }) {
  const set = (key: string, value: unknown) => setOptions((current) => ({ ...current, [key]: value }));
  const fields = (spec.options ?? []).filter((option) => !option.showWhen || String(options[option.showWhen.key]) === String(option.showWhen.equals));
  return (
    <div className="options-panel card">
      <div className="pane__head"><div><span className="micro">Controls</span><strong>{t("tool.options")}</strong></div><span className="pulse-dot" /></div>
      {fields.length === 0 ? (
        <p className="muted">{t("tool.noControls")}</p>
      ) : (
        <div className="options-panel__fields">
          {fields.map((option) => <OptionField key={option.key} option={option} value={options[option.key]} set={(value) => set(option.key, value)} />)}
        </div>
      )}
      <button className="link btn btn--sm" onClick={() => setOptions(defaults(spec))}><RotateCcw size={13} /> {t("tool.resetControls")}</button>
    </div>
  );
}

function OptionField({ option, value, set }: { option: OptionSpec; value: unknown; set: (value: unknown) => void }) {
  const id = `option-${option.key}`;
  const label = <label htmlFor={id} className="option-label">{option.label}</label>;
  const help = option.help ? <p className="option-help">{option.help}</p> : null;
  let control: ReactNode = null;
  switch (option.type) {
    case "select":
      control = <select id={id} className="field" value={String(value ?? "")} onChange={(event) => set(event.target.value)}>{(option.options ?? []).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>;
      break;
    case "text":
      control = <input id={id} className="field" type="text" value={String(value ?? "")} placeholder={option.placeholder} onChange={(event) => set(event.target.value)} />;
      break;
    case "textarea":
      control = <textarea id={id} className="field" value={String(value ?? "")} placeholder={option.placeholder} onChange={(event) => set(event.target.value)} />;
      break;
    case "number":
    case "range":
      control = (
        <div className="option-range">
          {option.type === "range" && <input id={id} type="range" min={option.min} max={option.max} step={option.step ?? 1} value={Number(value ?? option.min ?? 0)} onChange={(event) => set(Number(event.target.value))} />}
          <input id={option.type === "range" ? undefined : id} className="field tnum" type="number" min={option.min} max={option.max} step={option.step ?? 1} value={Number(value ?? "")} onChange={(event) => set(Number(event.target.value))} />
        </div>
      );
      break;
    case "boolean":
      control = <button id={id} className={`toggle${value ? " is-on" : ""}`} role="switch" aria-checked={Boolean(value)} onClick={() => set(!value)}><span /></button>;
      break;
    case "color":
      control = <div className="option-color"><input id={id} type="color" value={String(value ?? "#ff5a1f")} onChange={(event) => set(event.target.value)} /><span className="micro">{String(value ?? "#ff5a1f")}</span></div>;
      break;
    case "multiselect": {
      const selected = Array.isArray(value) ? value as string[] : [];
      control = <div className="option-multi">{(option.options ?? []).map((item) => (
        <button key={item.value} className="chip" aria-pressed={selected.includes(item.value)} onClick={() => set(selected.includes(item.value) ? selected.filter((entry) => entry !== item.value) : [...selected, item.value])}>{item.label}</button>
      ))}</div>;
      break;
    }
    case "keyvalue": {
      const pairs = value && typeof value === "object" && !Array.isArray(value) ? Object.entries(value as Record<string, string>) : [];
      control = <div className="option-kv">
        {pairs.map(([key, val], index) => (
          <div className="option-kv__row" key={`${key}-${index}`}>
            <input className="field" value={key} aria-label={`${option.label} key ${index + 1}`} onChange={(event) => { const next = pairs.map((entry, i) => i === index ? [event.target.value, entry[1]] : entry); set(Object.fromEntries(next)); }} />
            <input className="field" value={val} aria-label={`${option.label} value ${index + 1}`} onChange={(event) => { const next = pairs.map((entry, i) => i === index ? [entry[0], event.target.value] : entry); set(Object.fromEntries(next)); }} />
            <button className="icon-btn" aria-label="Remove row" onClick={() => set(Object.fromEntries(pairs.filter((_, i) => i !== index)))}><X size={14} /></button>
          </div>
        ))}
        <button className="btn btn--quiet btn--sm" onClick={() => set(Object.fromEntries([...pairs, ["", ""]]))}>Add row</button>
      </div>;
      break;
    }
    case "file":
      control = <input id={id} className="field" type="file" onChange={(event) => set(event.target.files?.[0] ?? null)} />;
      break;
  }
  return <div className="option-field" data-qa="tool-option">{label}{control}{help}{option.resettable && <button className="link micro" onClick={() => set(option.default ?? "")}>Reset</button>}</div>;
}

/* ------------------------------- preview ---------------------------------- */

function Preview({ spec, result }: { spec: ToolSpec; result: ToolResult | null }) {
  const kind: PreviewKind = result?.preview?.kind ?? spec.preview ?? "none";
  const urls = useMemo(() => (result?.files ?? []).filter((file) => /^(image|audio|video|application\/pdf)/.test(file.blob.type)).slice(0, 4)
    .map((file) => ({ name: file.name, type: file.blob.type, url: URL.createObjectURL(file.blob) })), [result]);
  useEffect(() => () => urls.forEach((entry) => URL.revokeObjectURL(entry.url)), [urls]);
  const text = result?.text ?? (result?.json !== undefined ? JSON.stringify(result.json, null, 2) : "");

  if (!result) return null;
  if (kind === "image") {
    const image = urls.find((url) => url.type.startsWith("image/"));
    const data = typeof result.preview?.data === "string" ? result.preview.data : null;
    return <div className="preview preview--image">{image ? <img src={image.url} alt="Result preview" /> : data ? <img src={data} alt="Result preview" /> : <p className="muted">No image preview available. Download the result to view it.</p>}</div>;
  }
  if (kind === "html") {
    const html = result.html ?? (typeof result.preview?.data === "string" ? result.preview.data : "");
    return <iframe className="preview preview--frame" title="HTML preview" sandbox="" srcDoc={DOMPurify.sanitize(html)} />;
  }
  if (kind === "pdf") {
    const pdf = urls.find((url) => url.type === "application/pdf");
    return pdf ? <iframe className="preview preview--frame" title="PDF preview" src={pdf.url} /> : <p className="muted">Download the PDF to inspect every page.</p>;
  }
  if (kind === "table") {
    const rows = tableRows(result);
    return <div className="preview preview--table card"><table><thead><tr>{Object.keys(rows[0] ?? {}).map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.slice(0, 8).map((row, index) => <tr key={index}>{Object.values(row).map((value, i) => <td key={i}>{String(value)}</td>)}</tr>)}</tbody></table>{rows.length > 8 && <p className="micro">Showing 8 of {rows.length} rows</p>}</div>;
  }
  if (kind === "chart") {
    const values = chartValues(result);
    const max = Math.max(1, ...values.map((entry) => entry.value));
    return <div className="preview preview--chart card">{values.length ? values.slice(0, 10).map((entry, index) => <div key={`${entry.label}-${index}`} className="chart-row"><span>{entry.label}</span><span className="chart-bar"><i style={{ width: `${Math.max(2, entry.value / max * 100)}%` }} /></span><span className="tnum">{entry.value}</span></div>) : <p className="muted">No numeric data to chart.</p>}</div>;
  }
  if (kind === "diff") {
    return <pre className="preview preview--diff">{text.split("\n").slice(0, 120).map((line, index) => <span key={index} className={line.startsWith("+") ? "is-add" : line.startsWith("-") ? "is-remove" : ""}>{line}{"\n"}</span>)}</pre>;
  }
  if (kind === "color") {
    const color = typeof result.preview?.data === "string" ? result.preview.data : text.trim();
    return <div className="preview preview--color"><span className="color-swatch" style={{ background: /^#[0-9a-f]{3,8}$/i.test(color) ? color : "#ff5a1f" }} /><code>{color || "No color returned"}</code></div>;
  }
  if (kind === "audio" || kind === "video") {
    const url = urls.find((entry) => entry.type.startsWith(kind));
    return url ? <div className="preview preview--media">{kind === "audio" ? <audio controls src={url.url} /> : <video controls src={url.url} />}</div> : <p className="muted">Download the result to play it.</p>;
  }
  if (kind === "mixed") {
    return <div className="preview preview--mixed">{urls.length ? urls.map((entry) => <a key={entry.url} href={entry.url} download={entry.name} className="preview-file"><span className="micro">{fileExtension(entry.name)}</span>{entry.name}<Download size={14} /></a>) : <p className="muted">The result has no downloadable preview.</p>}</div>;
  }
  if (kind === "none") return <div className="preview preview--none"><Check size={18} /><span>Complete. Use the output controls to copy or save.</span></div>;
  return <pre className="preview preview--text">{text || "The runner returned no text output."}</pre>;
}

function tableRows(result: ToolResult): Array<Record<string, unknown>> {
  const value = result.json ?? result.preview?.data;
  if (Array.isArray(value) && value.every((entry) => entry && typeof entry === "object")) return value as Array<Record<string, unknown>>;
  const text = result.text ?? "";
  const lines = text.split("\n").filter(Boolean);
  if (lines.length < 2) return [];
  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const headers = lines[0].split(delimiter);
  return lines.slice(1, 40).map((line) => Object.fromEntries(line.split(delimiter).map((cell, index) => [headers[index] ?? `col ${index + 1}`, cell])));
}

function chartValues(result: ToolResult): Array<{ label: string; value: number }> {
  const value = result.json ?? result.preview?.data;
  if (Array.isArray(value)) return value.slice(0, 10).map((entry, index) => {
    if (typeof entry === "number") return { label: String(index + 1), value: entry };
    if (entry && typeof entry === "object") {
      const record = entry as Record<string, unknown>;
      const numeric = Object.entries(record).find(([, item]) => typeof item === "number");
      return { label: String(numeric?.[0] ?? `Item ${index + 1}`), value: Number(numeric?.[1] ?? 0) };
    }
    return { label: `Item ${index + 1}`, value: 0 };
  });
  return Object.entries((result.metadata ?? {})).filter(([, item]) => typeof item === "number").map(([label, item]) => ({ label, value: Number(item) }));
}
