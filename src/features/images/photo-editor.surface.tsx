import { useEffect, useMemo, useState } from "react";
import type { FeatureSurfaceProps } from "../../core/ui-contract";
import { EFFECT_NAMES } from "./helpers/effects";

const EMPTY = { crop: false, degrees: 0, flipH: false, flipV: false, width: 0, height: 0, effect: "", amount: 1, radius: 3, text: "", frame: false };

/** Editor-like surface for crop, rotate, resize, filter, text and frame. */
export default function PhotoEditorSurface({ input, result, status, setInput, run }: FeatureSurfaceProps) {
  const [draft, setDraft] = useState<Record<string, unknown>>(EMPTY);
  const preview = useMemo(() => {
    const previewFile = result?.preview?.data;
    return previewFile instanceof Blob ? URL.createObjectURL(previewFile) : "";
  }, [result]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const patch = (changes: Record<string, unknown>) => {
    setDraft((current) => {
      const next = { ...current, ...changes };
      setInput({ options: next });
      return next;
    });
  };

  const number = (key: string, fallback: number) => Number(draft[key] ?? fallback);

  return (
    <section className="feature-surface photo-editor" aria-label="Photo editor">
      <div className="feature-surface__controls">
        <label>Rotation
          <input type="range" min={-180} max={180} step={90} value={number("degrees", 0)}
            onChange={(event) => patch({ degrees: Number(event.target.value) })} />
          <output>{number("degrees", 0)}°</output>
        </label>
        <label className="check"><input type="checkbox" checked={Boolean(draft.flipH)} onChange={(event) => patch({ flipH: event.target.checked })} /> Flip horizontal</label>
        <label className="check"><input type="checkbox" checked={Boolean(draft.flipV)} onChange={(event) => patch({ flipV: event.target.checked })} /> Flip vertical</label>
        <label>Width (px)
          <input type="number" min={1} max={16384} value={number("width", 0)} onChange={(event) => patch({ width: Number(event.target.value) })} />
        </label>
        <label>Height (px)
          <input type="number" min={1} max={16384} value={number("height", 0)} onChange={(event) => patch({ height: Number(event.target.value) })} />
        </label>
        <label>Effect
          <select value={String(draft.effect ?? "")} onChange={(event) => patch({ effect: event.target.value })}>
            <option value="">None</option>
            {EFFECT_NAMES.map((effect) => <option key={effect} value={effect}>{effect}</option>)}
          </select>
        </label>
        <label>Intensity
          <input type="range" min={0} max={1} step={0.05} value={number("amount", 1)}
            onChange={(event) => patch({ amount: Number(event.target.value) })} />
        </label>
        <label>Caption
          <input type="text" value={String(draft.text ?? "")} placeholder="Optional caption"
            onChange={(event) => patch({ text: event.target.value })} />
        </label>
        <label className="check"><input type="checkbox" checked={Boolean(draft.frame)} onChange={(event) => patch({ frame: event.target.checked })} /> Add frame</label>
      </div>
      <div className="feature-surface__stage">
        {preview ? <img src={preview} alt="Edited result" /> : <p>Upload a photo, then choose edits and run.</p>}
        <button type="button" className="btn" disabled={status === "running" || !input.files?.length} onClick={run}>Apply edits</button>
      </div>
    </section>
  );
}
