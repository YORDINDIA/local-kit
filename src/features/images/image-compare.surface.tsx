import { useEffect, useMemo, useState } from "react";
import type { FeatureSurfaceProps } from "../../core/ui-contract";

/** Two-file compare surface with a slider or difference view. */
export default function ImageCompareSurface({ input, result, status, setInput, run }: FeatureSurfaceProps) {
  const [mode, setMode] = useState("difference");
  const [position, setPosition] = useState(50);
  const preview = useMemo(() => {
    const data = result?.preview?.data;
    return data instanceof Blob ? URL.createObjectURL(data) : "";
  }, [result]);
  const sources = useMemo(() => (input.files ?? []).slice(0, 2).map((file) => URL.createObjectURL(file)), [input.files]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
    sources.forEach((url) => URL.revokeObjectURL(url));
  }, [preview, sources]);

  const selectMode = (value: string) => {
    setMode(value);
    setInput({ options: { ...(input.options ?? {}), mode: value } });
  };

  return (
    <section className="feature-surface image-compare" aria-label="Image comparison">
      <div className="feature-surface__controls">
        <label>View
          <select value={mode} onChange={(event) => selectMode(event.target.value)}>
            <option value="difference">Difference</option>
            <option value="slider">Side by side</option>
          </select>
        </label>
        <label>Comparison position
          <input type="range" min={0} max={100} value={position} onChange={(event) => setPosition(Number(event.target.value))} />
        </label>
        <button type="button" className="btn" disabled={status === "running" || (input.files?.length ?? 0) < 2} onClick={run}>Compare</button>
      </div>
      <div className="feature-surface__stage">
        {sources.length === 2 && mode === "slider" ? (
          <div className="compare-overlay">
            <img src={sources[0]} alt="First image" />
            <div style={{ width: `${position}%`, overflow: "hidden", position: "absolute", inset: 0 }}>
              <img src={sources[1]} alt="Second image" style={{ maxWidth: "none" }} />
            </div>
          </div>
        ) : preview ? (
          <img src={preview} alt="Comparison result" />
        ) : (
          <p>Upload exactly two images to compare them.</p>
        )}
      </div>
    </section>
  );
}
