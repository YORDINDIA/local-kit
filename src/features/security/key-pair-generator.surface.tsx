// Custom surface for key pair, SSH key and RSA key generator aliases.
import { useState } from "react";
import { Check, Copy, Download, KeyRound, ShieldCheck } from "lucide-react";
import { registerSurface, type FeatureSurface, type FeatureSurfaceProps } from "../../core/ui-contract";
import type { KeyPairResult } from "./helpers/crypto";

type KeyTab = "sshPublic" | "publicPem" | "privatePem" | "publicJwk" | "privateJwk";

const KEY_TABS: Array<{ id: KeyTab; label: string }> = [
  { id: "sshPublic", label: "SSH Public" },
  { id: "publicPem", label: "Public PEM" },
  { id: "privatePem", label: "Private PEM" },
  { id: "publicJwk", label: "Public JWK" },
  { id: "privateJwk", label: "Private JWK" },
];

function KeyPairSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const kind = String(opts.kind ?? props.spec.preset?.kind ?? "");
  const algorithm = String(opts.algorithm ?? (kind === "rsa" ? "rsa" : "ed25519"));
  const bits = Number(opts.bits ?? 2048);

  const [tab, setTab] = useState<KeyTab>(kind === "rsa" ? "publicPem" : "sshPublic");
  const [copied, setCopied] = useState(false);

  const setOpt = (key: string, value: unknown) => props.setInput({ options: { ...opts, [key]: value } });

  const keyResult = props.result?.json as KeyPairResult | undefined;

  const activeText = (() => {
    if (!keyResult) return props.result?.text ?? "";
    switch (tab) {
      case "sshPublic": return keyResult.sshPublic;
      case "publicPem": return keyResult.publicPem;
      case "privatePem": return keyResult.privatePem;
      case "publicJwk": return JSON.stringify(keyResult.publicJwk, null, 2);
      case "privateJwk": return JSON.stringify(keyResult.privateJwk, null, 2);
    }
  })();

  const availableAlgorithms = kind === "ssh"
    ? [["ed25519", "Ed25519 (SSH)"], ["rsa", "RSA (SSH)"]]
    : kind === "rsa"
      ? [["rsa", "RSA (SPKI / PKCS#8)"]]
      : [["ed25519", "Ed25519 (SSH / PEM)"], ["rsa", "RSA (PKCS#8)"], ["ecdsa", "ECDSA P-256"]];

  const downloadText = () => {
    if (!activeText) return;
    const url = URL.createObjectURL(new Blob([activeText], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${props.spec.id}.txt`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  return (
    <section className="feature-surface key-pair-surface" aria-label="Key pair generator">
      <div className="pane__head" style={{ marginBottom: 4 }}>
        <div>
          <span className="micro">WebCrypto Key Generation</span>
          <strong>Asymmetric Key Pair Studio</strong>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="btn btn--primary btn--sm" onClick={props.run} disabled={props.status === "running"}>
            <KeyRound size={14} /> Generate
          </button>
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            disabled={!activeText}
            onClick={() => { props.copy(activeText); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
          {(props.result?.files?.length ?? 0) > 0 && (
            <button type="button" className="btn btn--quiet btn--sm" onClick={downloadText}>
              <Download size={14} /> Download
            </button>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="card" style={{ padding: 14, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end" }}>
        <div className="option-field" style={{ flex: "1 1 220px" }}>
          <label className="option-label" htmlFor="kp-alg">Algorithm</label>
          <select
            id="kp-alg"
            className="field"
            value={algorithm}
            disabled={kind === "rsa"}
            onChange={(e) => setOpt("algorithm", e.target.value)}
          >
            {availableAlgorithms.map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </div>

        {(algorithm === "rsa" || kind === "rsa") && (
          <div className="option-field" style={{ width: 160 }}>
            <label className="option-label" htmlFor="kp-bits">Key size (bits)</label>
            <select
              id="kp-bits"
              className="field tnum"
              value={bits}
              onChange={(e) => setOpt("bits", Number(e.target.value))}
            >
              <option value={2048}>2048-bit</option>
              <option value={3072}>3072-bit</option>
              <option value={4096}>4096-bit</option>
            </select>
          </div>
        )}

        <span className="chip" style={{ minHeight: 34, color: "var(--local-ink)", background: "var(--local-soft)", marginLeft: "auto" }}>
          <ShieldCheck size={14} /> Keys stay in this tab
        </span>
      </div>

      {props.error && (
        <div className="output-error card" role="alert">
          <strong>Key generation failed</strong>
          <p className="muted">{props.error}</p>
        </div>
      )}

      {props.result ? (
        <div className="surface-result" style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <span className="chip is-active" style={{ minHeight: 28, fontSize: 11 }}>
                {keyResult?.algorithm ?? String(props.result.metadata?.algorithm ?? algorithm.toUpperCase())}
              </span>
              {keyResult?.fingerprintSha256 && (
                <span className="chip tnum" style={{ minHeight: 28, fontSize: 11, fontFamily: "var(--font-mono)" }}>
                  SHA256: {keyResult.fingerprintSha256.slice(0, 35)}…
                </span>
              )}
            </div>
          </div>

          <div className="pane__tabs" role="tablist" aria-label="Key export format" style={{ marginBottom: 0, flexWrap: "wrap" }}>
            {KEY_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={tab === item.id ? "is-active" : ""}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <pre className="dsh-feature-text" style={{ minHeight: 160, maxHeight: 320 }}>
            {activeText}
          </pre>

          {(props.result.files?.length ?? 0) > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {(props.result.files ?? []).map((f, i) => (
                <button key={f.name} type="button" className="btn btn--quiet btn--sm" onClick={() => props.download(i)}>
                  <Download size={13} /> {f.name}
                </button>
              ))}
            </div>
          )}

          {props.result.notice && <p className="output-notice" style={{ marginBottom: 0 }}>{props.result.notice}</p>}
        </div>
      ) : (
        <div className="pane__placeholder card">
          <KeyRound size={24} style={{ color: "var(--local)" }} />
          <strong>Generate an asymmetric key pair</strong>
          <p className="muted">Creates OpenSSH public, SPKI/PKCS#8 PEM, and JWK keys directly via browser WebCrypto.</p>
          <button type="button" className="btn btn--primary btn--sm" onClick={props.run}>
            <KeyRound size={14} /> Generate
          </button>
        </div>
      )}
    </section>
  );
}

(KeyPairSurface as FeatureSurface).managesOptions = true;
registerSurface("key-pair-generator", KeyPairSurface, { managesOptions: true });
export default KeyPairSurface;
