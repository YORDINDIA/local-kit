// Custom surface for all generator aliases (password, passphrase, string,
// secret, hex, base64, PIN).

import type { FeatureSurfaceProps } from "../../core/ui-contract";

const MODES = [
  ["password", "Password"], ["passphrase", "Passphrase"], ["string", "Random string"],
  ["secret", "Secret key"], ["hex", "Random hex"], ["base64", "Base64 key"], ["pin", "PIN"],
] as const;

export default function PasswordGeneratorSurface(props: FeatureSurfaceProps) {
  const opts = (props.input.options ?? {}) as Record<string, unknown>;
  const mode = String(opts.mode ?? "password");
  const setOpt = (key: string, value: unknown) => props.setInput({ options: { ...opts, mode, [key]: value } });

  return (
    <section className="feature-surface generator-surface" aria-label="Secrets generator">
      <header className="surface-head">
        <div><h3>Secret generator</h3><p>Cryptographically random values. Nothing is stored.</p></div>
        <div className="surface-actions"><button type="button" onClick={props.run}>Generate</button></div>
      </header>
      <div className="surface-grid">
        <label>
          Type
          <select value={mode} onChange={(e) => setOpt("mode", e.target.value)}>
            {MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {mode === "password" && (
          <>
            <label>Length<input type="number" min={4} max={256} value={Number(opts.length ?? 20)} onChange={(e) => setOpt("length", Number(e.target.value))} /></label>
            <label className="checks"><input type="checkbox" checked={opts.lower !== false} onChange={(e) => setOpt("lower", e.target.checked)} /> Lowercase</label>
            <label className="checks"><input type="checkbox" checked={opts.upper !== false} onChange={(e) => setOpt("upper", e.target.checked)} /> Uppercase</label>
            <label className="checks"><input type="checkbox" checked={opts.digits !== false} onChange={(e) => setOpt("digits", e.target.checked)} /> Digits</label>
            <label className="checks"><input type="checkbox" checked={opts.symbols === true} onChange={(e) => setOpt("symbols", e.target.checked)} /> Symbols</label>
            <label className="checks"><input type="checkbox" checked={opts.avoidAmbiguous === true} onChange={(e) => setOpt("avoidAmbiguous", e.target.checked)} /> Avoid look-alikes</label>
          </>
        )}
        {mode === "passphrase" && (
          <>
            <label>Words<input type="number" min={2} max={20} value={Number(opts.words ?? 4)} onChange={(e) => setOpt("words", Number(e.target.value))} /></label>
            <label>Separator<input type="text" value={String(opts.separator ?? "-")} onChange={(e) => setOpt("separator", e.target.value)} /></label>
          </>
        )}
        {(mode === "secret" || mode === "hex" || mode === "base64") && (
          <label>Bytes<input type="number" min={1} max={128} value={Number(opts.bytes ?? 32)} onChange={(e) => setOpt("bytes", Number(e.target.value))} /></label>
        )}
        {(mode === "pin" || mode === "string") && (
          <label>Length<input type="number" min={3} max={64} value={Number(opts.length ?? 6)} onChange={(e) => setOpt("length", Number(e.target.value))} /></label>
        )}
        <label>How many<input type="number" min={1} max={50} value={Number(opts.howMany ?? 1)} onChange={(e) => setOpt("howMany", Number(e.target.value))} /></label>
      </div>
      {props.result && (
        <div className="surface-result">
          <p>{props.result.metadata?.strength} · {props.result.metadata?.entropyBits} bits of entropy</p>
          <pre>{props.result.text}</pre>
          <button type="button" onClick={() => props.copy(props.result?.text)}>Copy</button>
        </div>
      )}
      {props.error && <p role="alert">{props.error}</p>}
    </section>
  );
}
