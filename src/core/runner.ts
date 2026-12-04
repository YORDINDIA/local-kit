// Strict tool dispatch. No silent fallback. Generated manifest is written by
// scripts/generate-impl-manifest.mjs after feature modules are in place.

import type { ToolImplementation, ToolResult, ToolRunContext, ToolRunInput, ToolSpec } from "./types";
import { IMPL_LOADERS, MAIN_THREAD_IMPLS } from "./impl-manifest.generated";
import { runInWorker, supportsWorkerExecution } from "./worker/client";

const cache = new Map<string, ToolImplementation>();
const mainThreadSet = new Set<string>(MAIN_THREAD_IMPLS);

export async function loadImplementation(id: string): Promise<ToolImplementation> {
  const loader = (IMPL_LOADERS as Record<string, () => Promise<{ default: ToolImplementation }>>)[id];
  if (!loader) throw new Error(`No implementation registered for "${id}".`);
  const cached = cache.get(id);
  if (cached) return cached;
  const module = await loader();
  if (typeof module.default !== "function") throw new Error(`Implementation "${id}" has no default function.`);
  cache.set(id, module.default);
  return module.default;
}

export function usesMainThread(id: string): boolean {
  return mainThreadSet.has(id);
}

export function isWorkerSafe(id: string): boolean {
  return !mainThreadSet.has(id);
}

export function mergedOptions(spec: ToolSpec, input: ToolRunInput): Record<string, unknown> {
  return { ...(spec.preset ?? {}), ...(input.options ?? {}) };
}

export async function runTool(
  spec: ToolSpec,
  input: ToolRunInput,
  context?: Partial<ToolRunContext>,
): Promise<ToolResult> {
  const signal = context?.signal ?? new AbortController().signal;
  const options = mergedOptions(spec, input);
  if (isWorkerSafe(spec.impl) && supportsWorkerExecution()) {
    return runInWorker(spec.impl, { ...input, options }, spec, context?.onProgress, signal);
  }
  const ctx: ToolRunContext = { signal, onProgress: context?.onProgress };
  const impl = await loadImplementation(spec.impl);
  return impl({ ...input, options }, ctx);
}
