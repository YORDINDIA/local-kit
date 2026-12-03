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
}

export type FeatureSurface = ComponentType<FeatureSurfaceProps>;

const surfaces = new Map<string, FeatureSurface>();

export function registerSurface(implId: string, surface: FeatureSurface): void {
  surfaces.set(implId, surface);
}

export function getSurface(implId: string): FeatureSurface | undefined {
  return surfaces.get(implId);
}
