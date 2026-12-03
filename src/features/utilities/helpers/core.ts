// Shared computation helpers. No DOM access at module load.
import type { ToolImplementation, ToolResult, ToolRunContext } from "../../../core/types";

export type Options = Record<string, unknown>;
export type Outputs = Record<string, unknown>;

export function check(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("The operation was cancelled.", "AbortError");
}

export function progress(ctx: ToolRunContext, value: number, label?: string): void {
  if (!ctx.signal.aborted) ctx.onProgress?.(Math.max(0, Math.min(1, value)), label);
}

export function num(o: Options | undefined, key: string, fallback = 0): number {
  const raw = o?.[key];
  const value = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

export function str(o: Options | undefined, key: string, fallback = ""): string {
  const raw = o?.[key];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (Array.isArray(raw)) return raw.map((item) => String(item)).join(", ");
  return fallback;
}

export function bool(o: Options | undefined, key: string, fallback = false): boolean {
  const raw = o?.[key];
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  if (typeof raw === "string") return raw === "true" || raw === "1" || raw === "yes";
  return fallback;
}

export function list(o: Options | undefined, key: string): string[] {
  const raw = o?.[key];
  if (Array.isArray(raw)) return raw.map((item) => String(item));
  if (typeof raw === "string" && raw.trim() !== "") {
    return raw.split(/[\n,;]+/u).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

export function round(value: number, digits = 6): number {
  if (!Number.isFinite(value)) return value;
  const scale = 10 ** Math.max(0, Math.min(12, digits));
  return Math.round((value + Number.EPSILON) * scale) / scale;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function numbersFromText(text: string): number[] {
  return (text.match(/-?\d*\.?\d+(?:e[+-]?\d+)?/giu) ?? []).map(Number).filter(Number.isFinite);
}

function titleCase(key: string): string {
  return key.replace(/([A-Z])/gu, " $1").replace(/^./u, (c) => c.toUpperCase());
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return String(value);
    return Number(value.toFixed(8)).toString();
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => display(item)).join(", ") + (value.length > 20 ? ` … (+${value.length - 20})` : "");
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Build a real ToolImplementation from a pure calculation function. */
export function computed(fn: (o: Options, text: string, locale: string) => Outputs): ToolImplementation {
  return async (input, ctx) => {
    check(ctx.signal);
    const outputs = fn(input.options ?? {}, input.text ?? "", input.locale ?? "en");
    progress(ctx, 1, "Complete");
    const metadata: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(outputs)) {
      if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") metadata[key] = value;
    }
    const result: ToolResult = {
      json: outputs,
      text: Object.entries(outputs).map(([key, value]) => `${titleCase(key)}: ${display(value)}`).join("\n"),
      metadata,
    };
    return result;
  };
}

/** Helper for tools that need async work and custom result shape. */
export function asyncImpl(
  fn: (input: { text?: string; files?: File[]; options?: Options; handoff?: unknown; locale?: string }, ctx: ToolRunContext) => Promise<ToolResult>,
): ToolImplementation {
  return async (input, ctx) => {
    check(ctx.signal);
    const result = await fn(input, ctx);
    progress(ctx, 1, "Complete");
    return result;
  };
}

export function blobFile(name: string, blob: Blob, mime: string): Array<{ name: string; blob: Blob }> {
  return [{ name, blob: blob.type ? blob : new Blob([blob], { type: mime }) }];
}
