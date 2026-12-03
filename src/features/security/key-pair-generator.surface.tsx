// Custom surface for key pair, SSH key and RSA key generator aliases.

import type { FeatureSurfaceProps } from "../../core/ui-contract";

export default function KeyPairSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const kind = String(opts.kind ?? "");
  const algorithm = String(opts.algorithm ?? (kind === "rsa" ? "rsa" : "ed25519"));
  const setOpt = (key: string, value: unknown) => props.setInput({ options: { ...opts, [key]: value } });

  return (
    <section className="feature-surface key-pair-surface" aria-label="Key pair generator">
      <header className="surface-head">
        <div><h3>Key pair generator</h3><p>Keys are created in this browser with WebCrypto.</p></div>
        <div className="surface-actions"><button type="button" onClick={props.run}>Generate</button></div>
      </header>
      <div className="surface-grid">
        <label>
          Algorithm
          <select value={algorithm} onChange={(e) => setOpt("algorithm", e.target.value)}>
            <option value="ed25519">Ed25519 (SSH)</option>
            <option value="rsa">RSA (PKCS#8)</option>
            <option value="ecdsa">ECDSA P-256</option>
          </select>
        </label>
        {algorithm === "rsa" && (
          <label>Bits<select value={Number(opts.bits ?? 2048)} onChange={(e) => setOpt("bits", Number(e.target.value))}>
            <option value={2048}>2048</option><option value={3072}>3072</option><option value={4096}>4096</option>
          </select></label>
        )}
      </div>
      {props.result && (
        <div className="surface-result">
          <pre>{props.result.text}</pre>
          <p>{props.result.notice}</p>
          {(props.result.files ?? []).map((f, i) => <button key={f.name} type="button" onClick={() => props.download(i)}>Download {f.name}</button>)}
        </div>
      )}
      {props.error && <p role="alert">{props.error}</p>}
    </section>
  );
}
