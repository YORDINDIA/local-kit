import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, ArrowUpRight, Check, ClipboardCopy, Keyboard, LockKeyhole,
  Monitor, Moon, ShieldCheck, Star, Sun, Trash2, X,
} from "lucide-react";
import type { Preferences } from "../../core/types";
import { registry, storage } from "../lib/bridge";
import { useApp } from "../lib/context";
import { bytes, count, timeAgo } from "../lib/format";
import { AccentHeading, EmptyState, SectionHead, ToolRow } from "../components/Primitives";

/* ------------------------------- saved pages ------------------------------- */

export function SavedPage({ kind }: { kind: "favorites" | "recent" }) {
  const { favorites, recentTools, recentFiles, navigate, t, openTool, locale } = useApp();
  const api = registry();
  const ids = kind === "favorites" ? favorites : recentTools;
  const tools = ids.map((id) => api.findTool(id) ?? api.TOOLS.find((tool) => tool.id === id)).filter(Boolean) as NonNullable<ReturnType<typeof api.findTool>>[];
  const title = kind === "favorites" ? t("pages.favorites") : t("pages.recent");
  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> Workspace</p>
        <AccentHeading as="h1">{title}</AccentHeading>
        <p className="lede">{kind === "favorites" ? "Pinned tools, kept only in this browser." : "The tools you opened recently. Tool names and times are local metadata."}</p>
        <div className="simple-hero__actions">
          <button className="btn btn--primary" onClick={() => navigate("/")}>Browse tools <ArrowRight size={15} /></button>
          {kind === "recent" && recentFiles.length > 0 && <button className="btn btn--quiet" onClick={() => navigate("/settings")}>Manage history <Trash2 size={14} /></button>}
        </div>
      </section>
      <section className="section section--tight">
        <SectionHead title={kind === "favorites" ? "Pinned tools" : "Recently opened"} detail={`${tools.length} tools`} />
        {tools.length ? (
          <div className="card saved-list">{tools.map((tool, index) => <ToolRow key={tool.id} tool={tool} index={index} showCategory />)}</div>
        ) : (
          <EmptyState
            art
            icon={kind === "favorites" ? <Star size={22} /> : <Keyboard size={22} />}
            title={kind === "favorites" ? "Nothing saved yet" : "No recent tools yet"}
            detail={kind === "favorites" ? "Star a tool and it will appear here." : "Open a tool and it will appear here."}
            action={<button className="btn btn--primary btn--sm" onClick={() => navigate("/images")}>Find a tool <ArrowUpRight size={13} /></button>}
          />
        )}
      </section>
      {kind === "recent" && recentFiles.length > 0 && (
        <section className="section">
          <SectionHead title="Recent files" detail="Names and thumbnails only. File contents are not stored." />
          <div className="card recent-files">
            {recentFiles.slice(0, 8).map((record) => (
              <div className="recent-file" key={record.id}>
                <span className="recent-file__thumb">{record.thumb ? <img src={record.thumb} alt="" /> : <span className="micro">{record.format.slice(0, 4)}</span>}</span>
                <span className="recent-file__body"><strong>{record.name}</strong><span className="micro">{bytes(record.size)} · {timeAgo(record.openedAt, locale)}</span></span>
                <button className="btn btn--quiet btn--sm" onClick={() => openTool(record.toolId)}>Reopen <ArrowUpRight size={12} /></button>
                <button className="icon-btn" onClick={() => void storage.removeRecentFile(record.id)} aria-label={`Remove ${record.name}`}><X size={14} /></button>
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
    setNotice("Local history cleared.");
  };
  const erase = async () => {
    await storage.eraseAll();
    setConfirmErase(false);
    setNotice("All local data erased. Reload to reset this view.");
  };

  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> Local preferences</p>
        <AccentHeading as="h1">{t("pages.settings")}</AccentHeading>
        <p className="lede">Small controls, stored only in this browser. Nothing is sent anywhere.</p>
      </section>

      <section className="section section--tight settings-grid">
        <div className="settings-card card">
          <SectionHead title="Appearance and layout" detail="How the workspace looks on this device." />
          <SettingRow label="Theme" help="Light, dark, or follow your system setting.">
            <div className="segmented" role="group" aria-label="Theme">
              {([["light", Sun], ["dark", Moon], ["system", Monitor]] as const).map(([value, Icon]) => (
                <button key={value} className={prefs.theme === value ? "is-active" : ""} onClick={() => set("theme", value)} aria-pressed={prefs.theme === value}><Icon size={14} /> {value}</button>
              ))}
            </div>
          </SettingRow>
          <SettingRow label="Sidebar" help="Keep the rail open or start with it collapsed.">
            <Toggle checked={!prefs.sidebarCollapsed} onChange={(value) => set("sidebarCollapsed", !value)} label="Show sidebar" />
          </SettingRow>
          <SettingRow label="Language" help="Languages are selected from the top bar and encoded in the URL.">
            <span className="setting-value micro">{prefs.locale.toUpperCase()}</span>
          </SettingRow>
        </div>

        <div className="settings-card card">
          <SectionHead title="Files and history" detail="What this browser may remember." />
          <SettingRow label="Remember recent files" help="Keep names, kinds and thumbnails. File contents are never stored.">
            <Toggle checked={prefs.rememberFiles} onChange={(value) => set("rememberFiles", value)} label="Remember files" />
          </SettingRow>
          <SettingRow label="Keep copies off by default" help="Ask before writing a local copy of a result.">
            <Toggle checked={prefs.keepFileCopies} onChange={(value) => set("keepFileCopies", value)} label="Keep copies off by default" />
          </SettingRow>
          <SettingRow label="Export defaults" help="Remember the last format you chose for a tool.">
            <span className="setting-value micro">{count(Object.keys(prefs.exportFormats ?? {}).length)} saved</span>
          </SettingRow>
          <div className="settings-actions">
            <button className="btn btn--quiet btn--sm" onClick={() => void clearHistory()}><Trash2 size={14} /> Clear history</button>
          </div>
        </div>

        <div className="settings-card card">
          <SectionHead title="Storage" detail="An estimate from this browser. No data leaves the device." />
          <div className="storage-meter">
            <div className="storage-meter__row"><span className="micro">Used by local metadata</span><strong className="tnum">{bytes(estimate.usage)}</strong></div>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${estimate.quota ? Math.max(1, Math.min(100, estimate.usage / estimate.quota * 100)) : 2}%` }} /></div>
            <div className="storage-meter__row"><span className="micro">Records</span><span className="tnum">{count(estimate.records)}</span></div>
            <div className="storage-meter__row"><span className="micro">Browser quota</span><span className="tnum">{estimate.quota ? bytes(estimate.quota) : "Not reported"}</span></div>
          </div>
          <div className="settings-actions">
            <button className="btn btn--danger btn--sm" onClick={() => setConfirmErase(true)}><Trash2 size={14} /> Erase all local data</button>
          </div>
        </div>
      </section>

      {notice && <p className="settings-notice" role="status"><Check size={14} /> {notice}</p>}

      {confirmErase && (
        <div className="modal-backdrop" onMouseDown={() => setConfirmErase(false)}>
          <div className="modal card" role="dialog" aria-modal="true" aria-label="Erase all local data" onMouseDown={(event) => event.stopPropagation()}>
            <h2>Erase all local data?</h2>
            <p className="muted">This removes favorites, preferences, recent names and any stored thumbnails from this browser. It cannot be undone.</p>
            <div className="modal__actions">
              <button className="btn btn--quiet" onClick={() => setConfirmErase(false)}>Keep my data</button>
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

export function PrivacyPage() {
  const { navigate } = useApp();
  const items = [
    { number: "01", title: "No uploads", body: "Files are read by this browser tab and processed in memory. The app has no file upload endpoint." },
    { number: "02", title: "No account", body: "You can use every tool without signing in. Favorites and recent names stay in local storage in this browser." },
    { number: "03", title: "Offline after first load", body: "The shell and cached assets open without a connection. Some tools need browser APIs that work offline." },
    { number: "04", title: "You choose when to save", body: "Results stay in the tab until you copy or download them. File contents are never written to local storage." },
  ];
  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><LockKeyhole size={13} /> Privacy note</p>
        <AccentHeading as="h1">Nothing leaves this device</AccentHeading>
        <p className="lede">Local processing is the product, not a setting. This page states exactly what stays where.</p>
        <button className="btn btn--quiet" onClick={() => navigate("/settings")}>Review local storage <ArrowRight size={15} /></button>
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
      <section className="section section--tight card privacy-detail">
        <AccentHeading as="h2">What is stored locally</AccentHeading>
        <ul>
          <li><ShieldCheck size={15} /> Preferences: theme, sidebar state and export choices.</li>
          <li><ShieldCheck size={15} /> Favorites and recent tool names with timestamps.</li>
          <li><ShieldCheck size={15} /> Optional recent file names and thumbnails when you enable that setting.</li>
          <li><X size={15} /> Never raw file contents, secrets or clipboard history.</li>
        </ul>
        <button className="link" onClick={() => navigate("/settings")}>Erase local data in Settings <ArrowUpRight size={13} /></button>
      </section>
    </>
  );
}

/* -------------------------------- contact --------------------------------- */

export function ContactPage() {
  const [copied, setCopied] = useState(false);
  const note = "local.kit feedback: [describe what you expected, what happened, and the tool name]";
  return (
    <>
      <section className="simple-hero">
        <p className="eyebrow micro"><span className="pulse-dot" /> Contact</p>
        <AccentHeading as="h1">Spotted something? Tell us</AccentHeading>
        <p className="lede">This build has no contact endpoint and no analytics. You can copy a short note and send it through the repository that shipped the app.</p>
        <button className="btn btn--primary" onClick={async () => { try { await navigator.clipboard.writeText(note); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } }}>
          <ClipboardCopy size={15} /> {copied ? "Note copied" : "Copy feedback note"}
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

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ["⌘", "K"], label: "Open the command palette" },
  { keys: ["/"], label: "Open search when you are not typing" },
  { keys: ["⌘", "O"], label: "Open a local file" },
  { keys: ["⌘", "V"], label: "Paste text into the current tool" },
  { keys: ["⌘", "↵"], label: "Run the current tool" },
  { keys: ["⌘", "E"], label: "Export the result" },
  { keys: ["⌘", "S"], label: "Save the current preferences" },
  { keys: ["⇧", "?"], label: "Show keyboard shortcuts" },
  { keys: ["↑", "↓"], label: "Move through palette results" },
  { keys: ["Esc"], label: "Close a palette, menu or dialog" },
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
        <p className="eyebrow micro"><Keyboard size={13} /> Keyboard</p>
        <AccentHeading as="h1">{t("pages.shortcuts")}</AccentHeading>
        <p className="lede">Every tool follows the same keyboard flow. No mouse is required.</p>
      </section>
      <section className="section section--tight"><ShortcutTable /></section>
      <section className="section section--tight"><button className="btn btn--quiet" onClick={() => navigate("/")}>Back to the workspace <ArrowRight size={15} /></button></section>
    </>
  );
}

export function ShortcutsDialog() {
  const { setShortcutsOpen } = useApp();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setShortcutsOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setShortcutsOpen]);
  return (
    <div className="modal-backdrop" onMouseDown={() => setShortcutsOpen(false)}>
      <div className="modal modal--wide card" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal__head"><h2>Keyboard shortcuts</h2><button className="icon-btn" onClick={() => setShortcutsOpen(false)} aria-label="Close"><X size={16} /></button></div>
        <ShortcutTable />
      </div>
    </div>
  );
}
