import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, ArrowUpRight, Check, ClipboardCopy, Cpu, HardDrive, Keyboard,
  LockKeyhole, Monitor, Moon, ShieldCheck, Star, Sun, Trash2, Wifi, WifiOff, X,
} from "lucide-react";
import type { Preferences, RecentFileRecord } from "../../core/types";
import { asset } from "../../core/routes";
import { registry, storage } from "../lib/bridge";
import { useApp } from "../lib/context";
import { bytes, count, timeAgo } from "../lib/format";
import { AccentHeading, EmptyState, SectionHead, ToolRow } from "../components/Primitives";

/* ------------------------------- saved pages ------------------------------- */

export function SavedPage({ kind }: { kind: "favorites" | "recent" }) {
  const { favorites, recentTools, recentFiles, navigate, t, openTool, locale, setHandoff, refreshRecentFiles } = useApp();
  const api = registry();
  const ids = kind === "favorites" ? favorites : recentTools;
  const tools = ids.map((id) => api.findTool(id) ?? api.TOOLS.find((tool) => tool.id === id)).filter(Boolean) as NonNullable<ReturnType<typeof api.findTool>>[];
  const title = kind === "favorites" ? t("pages.favorites") : t("pages.recent");

  const reopenFile = async (record: RecentFileRecord) => {
    if (record.blob) {
      const file = new File([record.blob], record.name, { type: record.type || record.blob.type || "application/octet-stream" });
      const textLike = /\.(txt|md|csv|tsv|json|jsonl|ya?ml|js|jsx|ts|tsx|py|css|html|xml|log)$/i.test(file.name) || file.type.startsWith("text/");
      let text: string | undefined;
      if (textLike) {
        try { text = await file.text(); } catch { text = undefined; }
      }
      setHandoff({ files: [file], text, source: "picker", at: Date.now() });
    }
    openTool(record.toolId === "home" ? "file-inspector" : record.toolId);
  };

  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> Workspace</p>
        <AccentHeading as="h1">{title}</AccentHeading>
        <p className="lede">{kind === "favorites" ? "Pinned tools, kept only in this browser." : "The tools you opened recently. Tool names and times are local metadata."}</p>
        <div className="simple-hero__actions">
          <button className="btn btn--primary" onClick={() => navigate("/")}>{t("nav.browseAll")} <ArrowRight className="icon-flip" size={15} /></button>
          {kind === "recent" && recentFiles.length > 0 && <button className="btn btn--quiet" onClick={() => navigate("/settings")}>Manage history <Trash2 size={14} /></button>}
        </div>
      </section>
      <section className="section section--tight">
        <SectionHead title={kind === "favorites" ? "Pinned tools" : "Recently opened"} detail={t("category.results", { count: tools.length })} />
        {tools.length ? (
          <div className="card saved-list">
            {tools.map((tool, index) => (
              <ToolRow key={tool.id} tool={tool} index={index} showCategory pinned={kind === "favorites"} />
            ))}
          </div>
        ) : (
          <EmptyState
            art
            icon={kind === "favorites" ? <Star size={22} /> : <Keyboard size={22} />}
            title={kind === "favorites" ? "Nothing saved yet" : "No recent tools yet"}
            detail={kind === "favorites" ? "Star a tool and it will appear here." : "Open a tool and it will appear here."}
            action={<button className="btn btn--primary btn--sm" onClick={() => navigate("/images")}>Find a tool <ArrowUpRight className="icon-flip" size={13} /></button>}
          />
        )}
      </section>
      {kind === "recent" && recentFiles.length > 0 && (
        <section className="section">
          <SectionHead title={t("home.recent")} detail="Names and thumbnails stay in this browser. Stored copies reopen with one click." />
          <div className="card recent-files">
            {recentFiles.slice(0, 12).map((record) => (
              <div className="recent-file" key={record.id}>
                <span className="recent-file__thumb">{record.thumb ? <img src={record.thumb} alt="" /> : <span className="micro">{record.format.slice(0, 4)}</span>}</span>
                <span className="recent-file__body">
                  <strong>{record.name}</strong>
                  <span className="micro">
                    {bytes(record.size)} · {timeAgo(record.openedAt, locale)}
                    {record.blob ? " · Saved copy" : ""}
                  </span>
                </span>
                <button className="btn btn--quiet btn--sm" onClick={() => void reopenFile(record)}>
                  {t("home.reopen")} <ArrowUpRight className="icon-flip" size={12} />
                </button>
                <button
                  className="icon-btn"
                  onClick={async () => {
                    await storage.removeRecentFile(record.id);
                    await refreshRecentFiles();
                  }}
                  aria-label={`Remove ${record.name}`}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/* ------------------------------- settings ---------------------------------- */

export function SettingsPage() {
  const { prefs, setPrefs, t, refreshRecentFiles } = useApp();
  const [estimate, setEstimate] = useState({ usage: 0, quota: 0, records: 0 });
  const [confirmErase, setConfirmErase] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { void storage.estimate().then(setEstimate); }, []);

  const set = <K extends keyof Preferences>(key: K, value: Preferences[K]) => { void setPrefs({ [key]: value } as Partial<Preferences>); };
  const clearHistory = async () => {
    await storage.clearRecentTools();
    await storage.clearRecentFiles();
    await refreshRecentFiles();
    setEstimate(await storage.estimate());
    setNotice("Local history cleared.");
  };
  const dropCopies = async () => {
    const dropped = await storage.dropFileCopies();
    await refreshRecentFiles();
    setEstimate(await storage.estimate());
    setNotice(dropped > 0 ? `Removed ${dropped} stored file ${dropped === 1 ? "copy" : "copies"}.` : "No stored file copies to remove.");
  };
  const erase = async () => {
    await storage.eraseAll();
    setConfirmErase(false);
    setEstimate(await storage.estimate());
    setNotice("All local data erased. Reload to reset this view.");
  };

  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> {t("pages.settingsEyebrow")}</p>
        <AccentHeading as="h1">{t("pages.settings")}</AccentHeading>
        <p className="lede">{t("pages.settingsLede")}</p>
      </section>

      <section className="section section--tight settings-grid">
        <div className="settings-card card">
          <SectionHead title={t("pages.settingsAppearance")} detail={t("pages.settingsAppearanceDetail")} />
          <SettingRow label={t("nav.theme")} help={t("pages.settingsThemeHelp")}>
            <div className="segmented" role="group" aria-label="Theme" data-qa="theme-group">
              {([["light", Sun, t("common.light")], ["dark", Moon, t("common.dark")], ["system", Monitor, t("common.system")]] as const).map(([value, Icon, label]) => (
                <button key={value} data-qa="theme-option" className={prefs.theme === value ? "is-active" : ""} onClick={() => set("theme", value)} aria-pressed={prefs.theme === value}><Icon size={14} /> {label}</button>
              ))}
            </div>
          </SettingRow>
          <SettingRow label={t("pages.settingsSidebar")} help={t("pages.settingsSidebarHelp")}>
            <Toggle checked={!prefs.sidebarCollapsed} onChange={(value) => set("sidebarCollapsed", !value)} label="Show sidebar" />
          </SettingRow>
          <SettingRow label={t("pages.settingsLocale")} help={t("pages.settingsLocaleHelp")}>
            <span className="setting-value micro">{prefs.locale.toUpperCase()}</span>
          </SettingRow>
        </div>

        <div className="settings-card card">
          <SectionHead title={t("pages.settingsHistory")} detail={t("pages.settingsHistoryDetail")} />
          <SettingRow label={t("pages.settingsRemember")} help={t("pages.settingsRememberHelp")}>
            <Toggle checked={prefs.rememberFiles} onChange={(value) => set("rememberFiles", value)} label="Remember files" />
          </SettingRow>
          <SettingRow label={t("pages.settingsKeepCopies")} help={t("pages.settingsKeepCopiesHelp")}>
            <Toggle checked={prefs.keepFileCopies} onChange={(value) => set("keepFileCopies", value)} label="Keep file copies locally" />
          </SettingRow>
          <SettingRow label={t("pages.settingsExports")} help={t("pages.settingsExportsHelp")}>
            <span className="setting-value micro">{count(Object.keys(prefs.exportFormats ?? {}).length)} saved</span>
          </SettingRow>
          <div className="settings-actions">
            <button className="btn btn--quiet btn--sm" data-qa="settings-clear" onClick={() => void clearHistory()}><Trash2 size={14} /> Clear history</button>
            <button className="btn btn--quiet btn--sm" onClick={() => void dropCopies()}><HardDrive size={14} /> Drop file copies</button>
          </div>
        </div>

        <div className="settings-card card">
          <SectionHead title={t("pages.settingsStorage")} detail={t("pages.settingsStorageDetail")} />
          <div className="storage-meter">
            <div className="storage-meter__row"><span className="micro">{t("pages.settingsUsedMetadata")}</span><strong className="tnum">{bytes(estimate.usage)}</strong></div>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${estimate.quota ? Math.max(1, Math.min(100, estimate.usage / estimate.quota * 100)) : 2}%` }} /></div>
            <div className="storage-meter__row"><span className="micro">{t("pages.settingsRecords")}</span><span className="tnum">{count(estimate.records)}</span></div>
            <div className="storage-meter__row"><span className="micro">{t("pages.settingsQuota")}</span><span className="tnum">{estimate.quota ? bytes(estimate.quota) : "Not reported"}</span></div>
          </div>
          <div className="settings-actions">
            <button className="btn btn--danger btn--sm" onClick={() => setConfirmErase(true)}><Trash2 size={14} /> Erase all local data</button>
          </div>
        </div>
      </section>

      {notice && <p className="settings-notice" data-qa="settings-notice" role="status"><Check size={14} /> {notice}</p>}

      {confirmErase && (
        <div className="modal-backdrop" onMouseDown={() => setConfirmErase(false)}>
          <div className="modal card" data-qa="erase-dialog" role="dialog" aria-modal="true" aria-label="Erase all local data" onMouseDown={(event) => event.stopPropagation()}>
            <h2>{t("pages.settingsConfirmEraseTitle")}</h2>
            <p className="muted">{t("pages.settingsConfirmEraseBody")}</p>
            <div className="modal__actions">
              <button className="btn btn--quiet" data-qa="erase-keep" onClick={() => setConfirmErase(false)}>Keep my data</button>
              <button className="btn btn--danger" onClick={() => void erase()}>Erase everything</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SettingRow({ label, help, children }: { label: string; help: string; children: ReactNode }) {
  return <div className="setting-row"><div><strong>{label}</strong><p className="muted">{help}</p></div><div>{children}</div></div>;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button className={`toggle${checked ? " is-on" : ""}`} role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>;
}

/* -------------------------------- privacy --------------------------------- */

interface CapabilityRow {
  name: string;
  supported: boolean;
  detail: string;
}

function probeSyncCapabilities(): CapabilityRow[] {
  const webp = (() => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      return canvas.toDataURL("image/webp").startsWith("data:image/webp");
    } catch { return false; }
  })();
  return [
    { name: "WebAssembly", supported: typeof WebAssembly === "object", detail: "Binary codecs & fast parsers" },
    { name: "Web Workers", supported: typeof Worker === "function", detail: "Background processing threads" },
    { name: "OffscreenCanvas", supported: typeof OffscreenCanvas !== "undefined", detail: "Worker image rendering" },
    { name: "Web Crypto", supported: typeof crypto !== "undefined" && Boolean(crypto.subtle), detail: "Hashing, keys & encryption" },
    { name: "WebP", supported: webp, detail: "Browser WebP image encoding" },
    { name: "AVIF", supported: false, detail: "Modern AVIF image decoding" },
    { name: "File System Access", supported: typeof window !== "undefined" && "showOpenFilePicker" in window, detail: "Direct local file picker API" },
    { name: "IndexedDB", supported: typeof indexedDB !== "undefined", detail: "Local metadata & session store" },
    { name: "Clipboard", supported: typeof navigator !== "undefined" && Boolean(navigator.clipboard), detail: "Async paste & copy access" },
    { name: "WebAudio", supported: typeof AudioContext !== "undefined" || (typeof window !== "undefined" && "webkitAudioContext" in window), detail: "Audio decoding & waveforms" },
  ];
}

export function PrivacyPage() {
  const { navigate, t } = useApp();
  const [online, setOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [swReady, setSwReady] = useState(() => (typeof navigator !== "undefined" ? Boolean(navigator.serviceWorker?.controller) : false));
  const [capabilities, setCapabilities] = useState<CapabilityRow[]>(() => probeSyncCapabilities());

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.ready.then(() => setSwReady(Boolean(navigator.serviceWorker?.controller))).catch(() => undefined);
    }

    // Minimal valid 1x1 AVIF image probe
    const img = new Image();
    img.onload = () => {
      setCapabilities((prev) => prev.map((row) => (row.name === "AVIF" ? { ...row, supported: img.width > 0 } : row)));
    };
    img.onerror = () => {
      setCapabilities((prev) => prev.map((row) => (row.name === "AVIF" ? { ...row, supported: false } : row)));
    };
    img.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8Wf2Q==";

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const items = [
    { number: "01", title: "No uploads", body: "Files are read by this browser tab and processed in memory. The app has no file upload endpoint." },
    { number: "02", title: "No account", body: "You can use every tool without signing in. Favorites and recent names stay in local storage in this browser." },
    { number: "03", title: "Offline after first load", body: "The shell and cached assets open without a connection. Every capability below runs directly in this tab." },
    { number: "04", title: "You choose when to save", body: "Results stay in the tab until you copy or download them. File copies are stored only if you enable them." },
  ];

  return (
    <>
      <section className="simple-hero privacy-hero">
        <div>
          <p className="eyebrow micro"><LockKeyhole size={13} /> {t("pages.privacyEyebrow")}</p>
          <AccentHeading as="h1">{t("pages.privacyTitle")}</AccentHeading>
          <p className="lede">{t("pages.privacyBody")}</p>
          <div className="simple-hero__actions">
            <button className="btn btn--quiet" onClick={() => navigate("/settings")}>Review local storage <ArrowRight className="icon-flip" size={15} /></button>
            <span className={`offline-pill${online ? " is-online" : " is-offline"}`} role="status">
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              <span>{online ? t("status.online") : t("status.offline")}</span>
              <span className="micro">· {swReady ? "Offline cache active" : "Live tab"}</span>
            </span>
          </div>
        </div>
        <figure className="privacy-hero__art card graph-paper">
          <img src={asset("/art/spot-privacy.webp")} alt="" decoding="async" />
        </figure>
      </section>

      <section className="section section--tight privacy-grid">
        {items.map((item) => (
          <article className="card privacy-card" key={item.number}>
            <span className="micro tnum">{item.number}</span>
            <h2 className="tile-title">{item.title}</h2>
            <p className="muted">{item.body}</p>
          </article>
        ))}
      </section>

      <section className="section section--tight card privacy-capabilities">
        <div className="section-head">
          <div>
            <AccentHeading as="h2">Browser capabilities</AccentHeading>
            <p className="muted">Live feature detection in this browser tab. No network calls are made to test these APIs.</p>
          </div>
          <span className="local-chip"><Cpu size={13} /> {capabilities.filter((c) => c.supported).length} / {capabilities.length} available</span>
        </div>
        <div className="capabilities-grid">
          {capabilities.map((cap) => (
            <div key={cap.name} className={`capability-row${cap.supported ? " is-supported" : ""}`}>
              <div>
                <strong>{cap.name}</strong>
                <span className="muted">{cap.detail}</span>
              </div>
              <span className={`capability-badge micro${cap.supported ? " is-ok" : ""}`}>
                {cap.supported ? "Supported" : "Unavailable"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="section section--tight card privacy-detail">
        <AccentHeading as="h2">What is stored locally</AccentHeading>
        <ul>
          <li><ShieldCheck size={15} /> Preferences: theme, sidebar state and export choices.</li>
          <li><ShieldCheck size={15} /> Favorites and recent tool names with timestamps.</li>
          <li><ShieldCheck size={15} /> Optional recent file names, thumbnails, and file copies only when you enable them in Settings.</li>
          <li><X size={15} /> Never raw file contents by default, secrets or clipboard history.</li>
        </ul>
        <button className="link" onClick={() => navigate("/settings")}>Erase local data in Settings <ArrowUpRight className="icon-flip" size={13} /></button>
      </section>
    </>
  );
}

/* -------------------------------- contact --------------------------------- */

export function ContactPage() {
  const [copied, setCopied] = useState(false);
  const { t } = useApp();
  const note = "local.kit feedback: [describe what you expected, what happened, and the tool name]";
  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> {t("pages.contact")}</p>
        <AccentHeading as="h1">Spotted something? Tell us</AccentHeading>
        <p className="lede">{t("pages.contactBody")} You can copy a short note and send it through the repository that shipped the app.</p>
        <button className="btn btn--primary" onClick={async () => { try { await navigator.clipboard.writeText(note); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } }}>
          <ClipboardCopy size={15} /> {copied ? t("tool.copied") : "Copy feedback note"}
        </button>
      </section>
      <section className="section section--tight contact-grid">
        <div className="card"><h2 className="tile-title">What helps</h2><p className="muted">The tool name, your browser, the input kind, and the step where the result stopped making sense.</p></div>
        <div className="card"><h2 className="tile-title">What we cannot answer here</h2><p className="muted">There is no account, ticket queue or support mailbox in this build. Issues go to the project maintainer through the source repository.</p></div>
      </section>
    </>
  );
}

/* ------------------------------- shortcuts --------------------------------- */

const SHORTCUTS: Array<{ keys: string[]; label: string; scope: "global" | "workspace" }> = [
  { keys: ["⌘", "K"], label: "Open the command palette", scope: "global" },
  { keys: ["/"], label: "Open search when you are not typing", scope: "global" },
  { keys: ["⇧", "?"], label: "Show keyboard shortcuts", scope: "global" },
  { keys: ["↑", "↓"], label: "Move through palette results", scope: "global" },
  { keys: ["Esc"], label: "Close a palette, menu or dialog", scope: "global" },
  { keys: ["⌘", "O"], label: "Open a local file", scope: "workspace" },
  { keys: ["⌘", "V"], label: "Paste text into the current tool", scope: "workspace" },
  { keys: ["⌘", "↵"], label: "Run the current tool", scope: "workspace" },
  { keys: ["⌘", "E"], label: "Export the result", scope: "workspace" },
  { keys: ["⌘", "S"], label: "Save the current preferences", scope: "workspace" },
];

export function ShortcutTable() {
  return (
    <div className="shortcut-table card">
      {SHORTCUTS.map((shortcut) => (
        <div className="shortcut-row" key={shortcut.label}>
          <span>{shortcut.label}</span>
          <span className="shortcut-keys">{shortcut.keys.map((key) => <kbd key={key}>{key}</kbd>)}</span>
        </div>
      ))}
    </div>
  );
}

export function ShortcutsPage() {
  const { t, navigate } = useApp();
  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><Keyboard size={13} /> {t("pages.shortcutsEyebrow")}</p>
        <AccentHeading as="h1">{t("pages.shortcuts")}</AccentHeading>
        <p className="lede">{t("pages.shortcutsLede")}</p>
      </section>
      <section className="section section--tight"><ShortcutTable /></section>
      <section className="section section--tight"><button className="btn btn--quiet" onClick={() => navigate("/")}>{t("nav.home")} <ArrowRight className="icon-flip" size={15} /></button></section>
    </>
  );
}

export function ShortcutsDialog() {
  const { setShortcutsOpen, t } = useApp();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setShortcutsOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setShortcutsOpen]);
  return (
    <div className="modal-backdrop" onMouseDown={() => setShortcutsOpen(false)}>
      <div className="modal modal--wide card" role="dialog" aria-modal="true" aria-label={t("pages.shortcuts")} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal__head"><h2>{t("pages.shortcuts")}</h2><button className="icon-btn" onClick={() => setShortcutsOpen(false)} aria-label={t("action.close")}><X size={16} /></button></div>
        <ShortcutTable />
      </div>
    </div>
  );
}
