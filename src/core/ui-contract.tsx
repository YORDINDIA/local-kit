// Optional custom surface contract. Feature agents may provide one per implementation.

import type { ComponentType } from "react";
import type { ToolRunInput, ToolResult, ToolSpec } from "./types";

export type ToolStatus = "idle" | "running" | "done" | "error";

export interface FeatureSurfaceProps {
  spec: ToolSpec;
  input: ToolRunInput;
  result: ToolResult | null;
  status: ToolStatus;
  progress: number;
  error: string | null;
  setInput: (patch: Partial<ToolRunInput>) => void;
  run: () => void;
  cancel: () => void;
  download: (fileIndex?: number) => void;
  copy: (text?: string) => void;
  /** Translate a UI key for the active locale. Surfaces fall back to English when absent. */
  t?: (key: string, vars?: Record<string, string | number>) => string;
  /** Active locale code, such as "en" or "ar". Absent means English. */
  locale?: string;
}

export interface FeatureSurfaceMeta {
  managesOptions?: boolean;
}

export type FeatureSurface = ComponentType<FeatureSurfaceProps> & { managesOptions?: boolean };

const surfaces = new Map<string, FeatureSurface>();
const surfaceMeta = new Map<string, FeatureSurfaceMeta>();
const metaBySurface = new WeakMap<FeatureSurface, FeatureSurfaceMeta>();

export function registerSurface(implId: string, surface: FeatureSurface, meta?: FeatureSurfaceMeta): void {
  surfaces.set(implId, surface);
  if (meta) {
    surfaceMeta.set(implId, meta);
    metaBySurface.set(surface, meta);
  }
}

export function getSurface(implId: string): FeatureSurface | undefined {
  return surfaces.get(implId);
}

export function surfaceManagesOptions(surface?: FeatureSurface): boolean {
  if (!surface) return false;
  return Boolean(surface.managesOptions ?? metaBySurface.get(surface)?.managesOptions);
}
