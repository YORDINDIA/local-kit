import { useEffect, useMemo, useState } from "react";
import type { FeatureSurfaceProps } from "../../core/ui-contract";

/** Live quality preview: the slider feeds the real encoder on each run. */
export default function ImageCompressSurface({ input, result, status, setInput, run }: FeatureSurfaceProps) {
  const [quality, setQuality] = useState(0.82);
  const [format, setFormat] = useState("jpeg");
  const preview = useMemo(() => {
    const data = result?.preview?.data;
    return data instanceof Blob ? URL.createObjectURL(data) : "";
  }, [result]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const update = (nextQuality: number, nextFormat: string) => {
    setQuality(nextQuality);
    setFormat(nextFormat);
    setInput({ options: { ...(input.options ?? {}), quality: nextQuality, format: nextFormat } });
  };

  const original = input.files?.[0]?.size ?? 0;
  const compressed = result?.files?.[0]?.blob.size ?? 0;
  const saved = original && compressed ? Math.round((1 - compressed / original) * 100) : 0;

  return (
    <section className="feature-surface image-compress" aria-label="Compression preview">
      <div className="feature-surface__controls">
        <label>Quality
          <input type="range" min={0.05} max={1} step={0.01} value={quality}
            onChange={(event) => update(Number(event.target.value), format)} />
          <output>{Math.round(quality * 100)}%</output>
        </label>
        <label>Format
          <select value={format} onChange={(event) => update(quality, event.target.value)}>
            <option value="jpeg">JPEG</option>
            <option value="webp">WebP</option>
            <option value="png">PNG</option>
            <option value="avif">AVIF</option>
          </select>
        </label>
        <button type="button" className="btn" disabled={status === "running" || !input.files?.length} onClick={run}>Preview</button>
      </div>
      <div className="feature-surface__stage">
        {preview ? <img src={preview} alt="Compressed preview" /> : <p>Drop an image to see a live quality preview.</p>}
        {compressed > 0 && <p className="micro">{original} B → {compressed} B ({saved}% smaller)</p>}
        {format === "avif" && <p className="micro">AVIF export depends on browser canvas support; an honest error appears if unsupported.</p>}
      </div>
    </section>
  );
}
