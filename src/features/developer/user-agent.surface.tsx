import { useMemo, useState } from "react";
import { Check, Copy, Download, Laptop, Play, RotateCcw, Sparkles } from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";
import { KeyboardTesterSurface } from "./keyboard-tester.surface";

const SAMPLE_UAS: Array<[string, string]> = [
  ["Chrome macOS", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"],
  ["Safari iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"],
  ["Firefox Linux", "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0"],
  ["Edge Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0"],
];

function parseUa(ua: string) {
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Unknown";
  const os = /Windows NT/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const engine = /AppleWebKit/.test(ua) ? "WebKit / Blink" : /Gecko/.test(ua) ? "Gecko" : "Unknown";
  const version = ua.match(/(?:Chrome|Firefox|Version|Edg|OPR)\/([\d.]+)/)?.[1] ?? "unknown";
  const mobile = /Mobile|Android|iPhone/.test(ua);
  return { browser, version, os, engine, device: mobile ? "Mobile" : "Desktop" };
}

function UserAgentSurface(props: FeatureSurfaceProps) {
  const mode = String(props.input.options?.mode ?? props.spec.preset?.mode ?? props.spec.id ?? "user-agent");
  const [copied, setCopied] = useState(false);

  if (mode === "keyboard-tester" || props.spec.id === "keyboard-tester") {
    return <KeyboardTesterSurface {...props} />;
  }

  const isBrowserInfo = mode === "browser-info" || props.spec.id === "browser-info";
  const uaText = props.input.text ?? "";

  const liveBrowserInfo = useMemo(() => {
    if (!isBrowserInfo) return null;
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    const scr = typeof screen !== "undefined" ? screen : undefined;
    const win = typeof window !== "undefined" ? window : undefined;
    return {
      userAgent: nav?.userAgent ?? "unavailable",
      language: nav?.language ?? "unknown",
      platform: nav?.platform ?? "unavailable",
      cores: nav?.hardwareConcurrency ?? "—",
      touchPoints: nav?.maxTouchPoints ?? 0,
      screen: scr ? `${scr.width} × ${scr.height} (${scr.colorDepth}-bit)` : "—",
      viewport: win ? `${win.innerWidth} × ${win.innerHeight} @ ${win.devicePixelRatio}x` : "—",
      darkMode: win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "Dark" : "Light",
      reducedMotion: win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "Yes" : "No",
    };
  }, [isBrowserInfo]);

  const parsedUa = useMemo(() => (uaText.trim() ? parseUa(uaText) : null), [uaText]);

  const copyPayload = isBrowserInfo
    ? JSON.stringify(liveBrowserInfo, null, 2)
    : parsedUa
      ? JSON.stringify({ ...parsedUa, raw: uaText }, null, 2)
      : (props.result?.text ?? "");

  if (isBrowserInfo && liveBrowserInfo) {
    return (
      <section className="feature-surface dsh-feature-surface" aria-label="Browser Info">
        <div className="dsh-feature-toolbar">
          <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
            <Play size={14} /> Run
          </button>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => { props.copy(copyPayload); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy JSON"}
            </button>
            <button type="button" className="btn btn--quiet btn--sm" disabled={!props.result} onClick={() => props.download()}>
              <Download size={14} /> Download
            </button>
          </div>
        </div>

        <dl className="metadata-grid" style={{ marginTop: 0 }}>
          <div><dt className="micro">Viewport</dt><dd className="tnum">{liveBrowserInfo.viewport}</dd></div>
          <div><dt className="micro">Screen</dt><dd className="tnum">{liveBrowserInfo.screen}</dd></div>
          <div><dt className="micro">Language</dt><dd>{liveBrowserInfo.language}</dd></div>
          <div><dt className="micro">Platform</dt><dd>{liveBrowserInfo.platform}</dd></div>
          <div><dt className="micro">CPU Cores</dt><dd className="tnum">{String(liveBrowserInfo.cores)}</dd></div>
          <div><dt className="micro">Touch Points</dt><dd className="tnum">{String(liveBrowserInfo.touchPoints)}</dd></div>
          <div><dt className="micro">Color Scheme</dt><dd>{liveBrowserInfo.darkMode}</dd></div>
          <div><dt className="micro">Reduced Motion</dt><dd>{liveBrowserInfo.reducedMotion}</dd></div>
        </dl>

        <div className="card" style={{ padding: 14, background: "var(--card-2)" }}>
          <div className="micro" style={{ marginBottom: 6 }}>User-Agent String</div>
          <code style={{ fontFamily: "var(--font-mono)", fontSize: 12, wordBreak: "break-word" }}>{liveBrowserInfo.userAgent}</code>
        </div>
      </section>
    );
  }

  return (
    <section className="feature-surface dsh-feature-surface" aria-label="User-Agent Inspector">
      <div className="dsh-feature-toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
          <Play size={14} /> Run
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.setInput({ text: navigator.userAgent })}>
          <Laptop size={14} /> Use my UA
        </button>
        {SAMPLE_UAS.map(([label, ua]) => (
          <button key={label} type="button" className="btn btn--quiet btn--sm" onClick={() => props.setInput({ text: ua })}>
            <Sparkles size={13} /> {label}
          </button>
        ))}
        {uaText && (
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => props.setInput({ text: "" })}>
            <RotateCcw size={14} /> Clear
          </button>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!copyPayload}
            onClick={() => { props.copy(copyPayload); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="btn btn--quiet btn--sm" disabled={!copyPayload} onClick={() => {
            const url = URL.createObjectURL(new Blob([copyPayload], { type: "text/plain;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `${props.spec.id}.txt`;
            document.body.append(a);
            a.click();
            window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
          }}>
            <Download size={14} /> Download
          </button>
        </div>
      </div>

      {props.error && (
        <div className="output-error card" role="alert">
          <strong>Parser error</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}

      <div className="generic-surface">
        <div className="pane" style={{ minHeight: 240 }}>
          <div className="pane__head" style={{ marginBottom: 10 }}>
            <div><span className="micro">Input</span><strong>User-Agent String</strong></div>
          </div>
          <textarea
            className="field tool-textarea"
            aria-label="User-Agent string"
            value={uaText}
            onChange={(e) => props.setInput({ text: e.target.value })}
            placeholder="Paste any User-Agent string or click Use my UA…"
            spellCheck={false}
            rows={6}
            style={{ minHeight: 150 }}
          />
        </div>

        <div className="pane pane--output" style={{ minHeight: 240 }}>
          <div className="pane__head" style={{ marginBottom: 10 }}>
            <div><span className="micro">Parsed</span><strong>Browser &amp; OS</strong></div>
          </div>
          {parsedUa ? (
            <dl className="metadata-grid" style={{ marginTop: 0 }}>
              <div><dt className="micro">Browser</dt><dd>{parsedUa.browser}</dd></div>
              <div><dt className="micro">Version</dt><dd className="tnum">{parsedUa.version}</dd></div>
              <div><dt className="micro">OS</dt><dd>{parsedUa.os}</dd></div>
              <div><dt className="micro">Engine</dt><dd>{parsedUa.engine}</dd></div>
              <div><dt className="micro">Device</dt><dd>{parsedUa.device}</dd></div>
            </dl>
          ) : (
            <div className="pane__placeholder" style={{ minHeight: 140 }}>
              <p className="muted">Paste a User-Agent or click <strong>Use my UA</strong> to inspect it locally.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

(UserAgentSurface as FeatureSurface).managesOptions = true;
registerSurface("user-agent", UserAgentSurface, { managesOptions: true });
export default UserAgentSurface;
