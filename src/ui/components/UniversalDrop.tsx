import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ClipboardPaste, FileUp, FolderUp, Sparkles, Upload } from "lucide-react";
import { useApp } from "../lib/context";
import { storage } from "../lib/bridge";
import { bytes } from "../lib/format";
import { detectFiles, recommendTools } from "../lib/recommend";

export function UniversalDrop() {
  const { setHandoff, openTool, t, navigate, refreshRecentFiles } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [hot, setHot] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName))) return;
      const pasted = event.clipboardData?.getData("text/plain");
      if (!pasted) return;
      setText(pasted);
      setFiles([]);
      setHandoff({ text: pasted, source: "paste", at: Date.now() });
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [setHandoff]);

  const acceptFiles = async (incoming: File[], source: "drop" | "picker") => {
    if (!incoming.length) return;
    setFiles(incoming);
    setText("");
    const first = incoming[0];
    const textLike = /\.(txt|md|csv|tsv|json|jsonl|ya?ml|js|jsx|ts|tsx|py|css|html|xml|log)$/i.test(first.name) || first.type.startsWith("text/");
    let content = "";
    if (textLike && incoming.length === 1) {
      try { content = await first.text(); } catch { content = ""; }
    }
    setHandoff({ files: incoming, text: content || undefined, source, at: Date.now() });
    void storage.addRecentFile(incoming.slice(0, 8), "home").then(() => { void refreshRecentFiles(); });
  };

  const paste = async () => {
    try {
      const pasted = await navigator.clipboard.readText();
      if (pasted) {
        setText(pasted);
        setFiles([]);
        setHandoff({ text: pasted, source: "paste", at: Date.now() });
      }
    } catch {
      setText("Press ⌘V or Ctrl+V to paste here.");
    }
  };

  const detected = detectFiles(files);
  const handoff = files.length ? { files, source: "drop" as const, at: Date.now() } : text ? { text, source: "paste" as const, at: Date.now() } : null;
  const recommended = recommendTools(handoff);

  return (
    <div className={`universal-drop card${hot ? " is-hot" : ""}`}>
      <div className="universal-drop__main">
        <div className={`drop-target${hot ? " is-hot" : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setHot(true); }}
          onDragOver={(event) => { event.preventDefault(); setHot(true); }}
          onDragLeave={(event) => { event.preventDefault(); if (!event.currentTarget.contains(event.relatedTarget as Node)) setHot(false); }}
          onDrop={(event) => { event.preventDefault(); setHot(false); void acceptFiles(Array.from(event.dataTransfer.files), "drop"); }}
        >
          <input ref={fileRef} type="file" multiple className="sr-only" aria-label="Choose files" onChange={(event) => void acceptFiles(Array.from(event.target.files ?? []), "picker")} />
          <input ref={folderRef} type="file" multiple className="sr-only" aria-label="Choose folder" {...{ webkitdirectory: "" }} onChange={(event) => void acceptFiles(Array.from(event.target.files ?? []), "picker")} />
          <span className="drop-target__icon"><Upload size={24} /></span>
          <strong>{files.length ? `${files.length} file${files.length === 1 ? "" : "s"} ready` : text ? "Text ready" : t("action.dropFiles")}</strong>
          <span className="muted">
            {files.length
              ? `${bytes(files.reduce((total, file) => total + file.size, 0))} · nothing uploaded`
              : text ? `${text.length} characters from your clipboard` : "Drop anywhere on this page, or choose below."}
          </span>
          <div className="drop-target__actions">
            <button className="btn btn--primary btn--sm" onClick={() => fileRef.current?.click()}><FileUp size={15} /> Choose files</button>
            <button className="btn btn--quiet btn--sm" onClick={() => folderRef.current?.click()}><FolderUp size={15} /> Choose folder</button>
            <button className="btn btn--quiet btn--sm" onClick={() => void paste()}><ClipboardPaste size={15} /> {t("action.paste")}</button>
          </div>
        </div>
        <div className="universal-drop__side">
          <p className="micro">Detected input</p>
          {detected.length || text ? (
            <ul className="detected-list">
              {detected.map((kind) => (
                <li key={`${kind.label}-${kind.format}`}>
                  <span className="detected-list__dot" />
                  <strong>{kind.label}</strong>
                  <span className="muted">{kind.format}</span>
                  <em className="tnum">{kind.count}</em>
                </li>
              ))}
              {text && <li><span className="detected-list__dot" /><strong>Text</strong><span className="muted">Clipboard</span><em className="tnum">1</em></li>}
            </ul>
          ) : (
            <p className="muted universal-drop__hint">Images, PDFs, spreadsheets, JSON, folders or plain text. Kinds are detected on this device.</p>
          )}
          <p className="micro">Recommended tools</p>
          <div className="recommend-list">
            {recommended.map((tool) => (
              <button key={tool.id} className="recommend-list__item" onClick={() => { if (handoff) setHandoff({ ...handoff, source: "recommend" }); openTool(tool.id); }}>
                <Sparkles size={14} />
                <span>{tool.name}</span>
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
          {(files.length > 0 || text) && (
            <button className="link btn btn--sm" onClick={() => navigate("/recent")}>See recent files <ArrowUpRight size={13} /></button>
          )}
        </div>
      </div>
    </div>
  );
}
