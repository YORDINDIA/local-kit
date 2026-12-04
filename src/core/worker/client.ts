// Typed worker RPC. AbortSignal is not cloneable, so cancellation is sent as
// a message. Implementations marked @main-thread never enter the worker.

import { loadImplementation, usesMainThread } from "../runner";
import type { ToolResult, ToolRunContext, ToolRunInput, ToolSpec } from "../types";
import type { WorkerRequest, WorkerResponse } from "./protocol";

export type RunOptions = Record<string, unknown> | Partial<ToolSpec> | undefined;

export type ProgressCallback = (value: number, label?: string) => void;

interface PendingRun {
  resolve: (result: ToolResult) => void;
  reject: (error: Error) => void;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
  onAbort?: () => void;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, PendingRun>();

function isToolSpec(options: RunOptions): options is Partial<ToolSpec> {
  return Boolean(options && typeof options === "object" && "preset" in options);
}

function mergedOptions(input: ToolRunInput, options: RunOptions): Record<string, unknown> {
  const fromInput = input?.options ?? {};
  if (!options) return fromInput;
  if (isToolSpec(options)) return { ...(options.preset ?? {}), ...fromInput };
  return { ...(options as Record<string, unknown>), ...fromInput };
}

function abortError(): Error {
  if (typeof DOMException !== "undefined") {
    return new DOMException("Worker run cancelled", "AbortError") as unknown as Error;
  }
  const error = new Error("Worker run cancelled");
  error.name = "AbortError";
  return error;
}

function settle(id: number, outcome: () => void): PendingRun | undefined {
  const entry = pending.get(id);
  if (!entry) return undefined;
  pending.delete(id);
  if (entry.signal && entry.onAbort) entry.signal.removeEventListener("abort", entry.onAbort);
  outcome();
  return entry;
}

function onMessage(message: WorkerResponse): void {
  if (message.type === "ready") return;
  const entry = pending.get(message.id);
  if (!entry) return;
  if (message.type === "progress") {
    entry.onProgress?.(message.value, message.label);
    return;
  }
  if (message.type === "done") {
    settle(message.id, () => entry.resolve(message.result));
    return;
  }
  const error = /cancel/i.test(message.message) ? abortError() : new Error(message.message);
  settle(message.id, () => entry.reject(error));
}

/** True when workers and OffscreenCanvas are both usable on this device. */
export function supportsWorkerExecution(): boolean {
  return typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";
}

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./entry.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => onMessage(event.data);
    worker.onerror = (event: ErrorEvent) => {
      const message = event.message || "Worker error";
      for (const [id, entry] of [...pending.entries()]) {
        pending.delete(id);
        if (entry.signal && entry.onAbort) entry.signal.removeEventListener("abort", entry.onAbort);
        entry.reject(new Error(message));
      }
      terminateWorker();
    };
    return worker;
  } catch {
    worker = null;
    return null;
  }
}

/** Terminate the shared worker and reject all in-flight runs. */
export function terminateWorker(): void {
  worker?.terminate();
  worker = null;
}

/** Run an implementation directly on the main thread. */
export async function runOnMainThread(
  implId: string,
  input: ToolRunInput,
  options?: RunOptions,
  onProgress?: ProgressCallback,
  signal?: AbortSignal,
): Promise<ToolResult> {
  const implementation = await loadImplementation(implId);
  const context: ToolRunContext = {
    signal: signal ?? new AbortController().signal,
    onProgress,
  };
  return implementation({ ...input, options: mergedOptions(input, options) }, context);
}

/**
 * Run an implementation in a module worker with progress and cancellation.
 * Falls back to the main thread for @main-thread impls or unsupported devices.
 */
export function runInWorker(
  implId: string,
  input: ToolRunInput,
  options?: RunOptions,
  onProgress?: ProgressCallback,
  signal?: AbortSignal,
): Promise<ToolResult> {
  if (usesMainThread(implId) || !supportsWorkerExecution()) {
    return runOnMainThread(implId, input, options, onProgress, signal);
  }
  const instance = getWorker();
  if (!instance) return runOnMainThread(implId, input, options, onProgress, signal);
  if (signal?.aborted) return Promise.reject(abortError());

  return new Promise<ToolResult>((resolve, reject) => {
    const id = nextId++;
    const entry: PendingRun = { resolve, reject, onProgress, signal };
    pending.set(id, entry);
    const onAbort = () => {
      const request: WorkerRequest = { type: "cancel", id };
      instance.postMessage(request);
    };
    entry.onAbort = onAbort;
    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    const request: WorkerRequest = {
      type: "run",
      id,
      implId,
      input,
      options: mergedOptions(input, options),
    };
    try {
      instance.postMessage(request);
    } catch (error) {
      settle(id, () => reject(error instanceof Error ? error : new Error(String(error))));
    }
  });
}
