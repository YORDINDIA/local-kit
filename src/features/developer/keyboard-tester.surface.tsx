import { useEffect, useState } from "react";
import { Check, Copy, Download, Keyboard, Play, RotateCcw, Trash2 } from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";

interface KeyCapture {
  id: number;
  type: "keydown" | "keyup";
  key: string;
  code: string;
  keyCode: number;
  location: number;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  at: string;
}

const LOCATION_LABELS: Record<number, string> = {
  0: "Standard (0)",
  1: "Left (1)",
  2: "Right (2)",
  3: "Numpad (3)",
};

const APP_SHORTCUTS: Array<[string, string]> = [
  ["⌘ / Ctrl + Enter", "Run the current tool"],
  ["⌘ / Ctrl + K", "Open command palette"],
  ["⌘ / Ctrl + S", "Save / download result"],
  ["⌘ / Ctrl + O", "Open file (file tools)"],
  ["Shift + ?", "Open keyboard shortcuts"],
  ["/", "Focus search"],
  ["Esc", "Cancel or close dialog"],
];

export function KeyboardTesterSurface(props: FeatureSurfaceProps) {
  const [listening, setListening] = useState(true);
  const [padFocused, setPadFocused] = useState(false);
  const [current, setCurrent] = useState<KeyCapture | null>(null);
  const [heldMods, setHeldMods] = useState({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false });
  const [history, setHistory] = useState<KeyCapture[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!listening) return;
    let seq = 1;

    const record = (e: KeyboardEvent, type: "keydown" | "keyup") => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)));
      if (inInput) return;

      if (padFocused && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) {
        e.preventDefault();
      }

      setHeldMods({ metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey });

      const entry: KeyCapture = {
        id: seq++,
        type,
        key: e.key === " " ? "Space" : e.key,
        code: e.code,
        keyCode: e.keyCode || e.which || 0,
        location: e.location,
        repeat: e.repeat,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        at: new Date().toLocaleTimeString(),
      };
      if (type === "keydown") {
        setCurrent(entry);
        setHistory((prev) => [entry, ...prev].slice(0, 20));
      }
    };

    const onDown = (e: KeyboardEvent) => record(e, "keydown");
    const onUp = (e: KeyboardEvent) => record(e, "keyup");
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [listening, padFocused]);

  const snapshotText = current
    ? JSON.stringify({
        key: current.key,
        code: current.code,
        keyCode: current.keyCode,
        location: LOCATION_LABELS[current.location] ?? current.location,
        modifiers: { meta: current.metaKey, ctrl: current.ctrlKey, alt: current.altKey, shift: current.shiftKey },
        historyCount: history.length,
      }, null, 2)
    : APP_SHORTCUTS.map(([k, desc]) => `${k}: ${desc}`).join("\n");

  const runSnapshot = () => {
    if (current) {
      props.setInput({
        handoff: {
          key: current.key,
          code: current.code,
          ctrlKey: current.ctrlKey,
          metaKey: current.metaKey,
          shiftKey: current.shiftKey,
          altKey: current.altKey,
        },
        options: {
          ...(props.input.options ?? {}),
          key: current.key,
          code: current.code,
        },
      });
    }
    props.run();
  };

  const downloadReport = () => {
    const blob = new Blob([snapshotText], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "keyboard-tester.json";
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const downloadLog = () => {
    const body = history.map((h) => `${h.at}\t${h.type ?? "keydown"}\tkey=${h.key}\tcode=${h.code}`).join("\n") + "\n";
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "keyboard-tester.txt";
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  return (
    <section className="feature-surface dsh-feature-surface dsh-feature-keyboard" aria-label="Keyboard Inspector">
      <div className="dsh-feature-toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={runSnapshot} disabled={props.status === "running"}>
          <Play size={14} /> Run
        </button>
        <button
          type="button"
          className={`chip${listening ? " is-active" : ""}`}
          aria-pressed={listening}
          onClick={() => setListening((v) => !v)}
        >
          {listening ? "Listening live" : "Capture paused"}
        </button>
        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() => { setCurrent(null); setHistory([]); }}
          disabled={!current && history.length === 0}
        >
          <RotateCcw size={14} /> Reset
        </button>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => { props.copy(snapshotText); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" onClick={downloadReport}>
            <Download size={14} /> Download JSON
          </button>
          <button type="button" className="btn btn--quiet btn--sm" disabled={!history.length} onClick={downloadLog}>
            <Download size={14} /> Download log (.txt)
          </button>
        </div>
      </div>

      {/* Live Keycap & Event Inspector */}
      <div className="generic-surface">
        <div className="pane" style={{ minHeight: 340, gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div><span className="micro">Live Capture</span><strong>Press any key</strong></div>
            <div style={{ display: "flex", gap: 6 }} aria-label="Active modifiers">
              {(
                [
                  ["Meta", heldMods.metaKey],
                  ["Ctrl", heldMods.ctrlKey],
                  ["Alt", heldMods.altKey],
                  ["Shift", heldMods.shiftKey],
                ] as const
              ).map(([label, active]) => (
                <span
                  key={label}
                  className={`chip${active ? " is-active" : ""}`}
                  style={{ minHeight: 26, padding: "0 9px", fontSize: 11 }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Keystroke capture pad"
            onFocus={() => setPadFocused(true)}
            onBlur={() => setPadFocused(false)}
            className="card"
            style={{
              padding: 24,
              display: "grid",
              placeItems: "center",
              gap: 12,
              minHeight: 170,
              background: padFocused ? "var(--local-soft)" : "var(--inset)",
              borderColor: padFocused ? "var(--local)" : "var(--rule-2)",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            {current ? (
              <>
                <kbd
                  style={{
                    minWidth: 72,
                    height: 58,
                    padding: "0 18px",
                    fontSize: 22,
                    borderRadius: 12,
                    boxShadow: "var(--shadow-2)",
                  }}
                >
                  {current.key}
                </kbd>
                <span className="micro tnum">
                  code: <strong>{current.code}</strong> · keyCode: <strong>{current.keyCode}</strong>
                  {current.repeat ? " · repeat" : ""}
                </span>
              </>
            ) : (
              <>
                <Keyboard size={28} style={{ color: "var(--local)" }} />
                <strong>Click here and press any key</strong>
                <span className="muted" style={{ fontSize: 13 }}>
                  Inspects <code>e.key</code>, <code>e.code</code>, <code>e.keyCode</code>, <code>e.location</code>, and modifier flags locally.
                </span>
              </>
            )}
          </div>

          {/* Detailed breakdown grid */}
          <dl className="metadata-grid" style={{ marginTop: 0 }}>
            <div>
              <dt className="micro">e.key</dt>
              <dd className="tnum" style={{ fontFamily: "var(--font-mono)" }}>{current?.key ?? "—"}</dd>
            </div>
            <div>
              <dt className="micro">e.code</dt>
              <dd className="tnum" style={{ fontFamily: "var(--font-mono)" }}>{current?.code ?? "—"}</dd>
            </div>
            <div>
              <dt className="micro">e.keyCode</dt>
              <dd className="tnum" style={{ fontFamily: "var(--font-mono)" }}>{current ? current.keyCode : "—"}</dd>
            </div>
            <div>
              <dt className="micro">e.location</dt>
              <dd className="tnum">{current ? (LOCATION_LABELS[current.location] ?? String(current.location)) : "—"}</dd>
            </div>
          </dl>
        </div>

        {/* Right pane: Keystroke History & App Shortcut Quick Reference */}
        <div className="pane pane--output" style={{ minHeight: 340, gap: 14 }}>
          <div className="pane__head" style={{ marginBottom: 0 }}>
            <div><span className="micro">History</span><strong>Recent keystrokes ({history.length})</strong></div>
            {history.length > 0 && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => setHistory([])}>
                <Trash2 size={13} /> Clear log
              </button>
            )}
          </div>

          <div className="card" style={{ maxHeight: 190, overflow: "auto", background: "var(--card)" }}>
            {history.length === 0 ? (
              <p className="muted" style={{ padding: 14, fontSize: 13 }}>No keystrokes captured yet.</p>
            ) : (
              <div className="preview preview--table" style={{ border: 0, marginTop: 0 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Key</th>
                      <th>Code</th>
                      <th>keyCode</th>
                      <th>Modifiers</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => {
                      const mods = [
                        item.metaKey && "⌘",
                        item.ctrlKey && "⌃",
                        item.altKey && "⌥",
                        item.shiftKey && "⇧",
                      ].filter(Boolean).join(" ");
                      return (
                        <tr key={item.id}>
                          <td><strong>{item.key}</strong></td>
                          <td style={{ fontFamily: "var(--font-mono)" }}>{item.code}</td>
                          <td className="tnum">{item.keyCode}</td>
                          <td>{mods || "—"}</td>
                          <td className="tnum faint">{item.at}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 14, background: "var(--card)", display: "grid", gap: 8 }}>
            <strong style={{ fontSize: 13 }}>local.kit Keyboard Shortcuts</strong>
            <div style={{ display: "grid", gap: 6 }}>
              {APP_SHORTCUTS.map(([keys, desc]) => (
                <div key={keys} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12 }}>
                  <kbd style={{ height: 22, padding: "0 7px" }}>{keys}</kbd>
                  <span className="muted">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

(KeyboardTesterSurface as FeatureSurface).managesOptions = true;
registerSurface("keyboard-tester", KeyboardTesterSurface, { managesOptions: true });
export default KeyboardTesterSurface;
