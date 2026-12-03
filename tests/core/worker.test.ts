// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  loadImplementation: vi.fn(),
  usesMainThread: vi.fn(() => true),
}));

vi.mock("../../src/core/runner", () => ({
  loadImplementation: mocks.loadImplementation,
  usesMainThread: mocks.usesMainThread,
}));

import { runInWorker, runOnMainThread, supportsWorkerExecution } from "../../src/core/worker/client";
import type { ToolImplementation } from "../../src/core/types";

describe("worker client main-thread fallback", () => {
  it("reports no worker support under jsdom", () => {
    expect(supportsWorkerExecution()).toBe(false);
  });

  it("merges options, forwards progress and returns results", async () => {
    const progress: number[] = [];
    const implementation: ToolImplementation = vi.fn(async (input, context) => {
      context.onProgress?.(0.5, "half");
      return { text: `${input.text}:${String((input.options ?? {}).mode)}` };
    });
    mocks.loadImplementation.mockResolvedValue(implementation);
    const result = await runInWorker("sample", { text: "ok" }, { mode: "fast" }, (value) => progress.push(value));
    expect(result.text).toBe("ok:fast");
    expect(progress).toEqual([0.5]);
  });

  it("passes an aborted signal to main-thread implementations", async () => {
    const controller = new AbortController();
    controller.abort();
    let signal: AbortSignal | undefined;
    mocks.loadImplementation.mockResolvedValue(async (_input, context) => {
      signal = context.signal;
      return {};
    });
    await runOnMainThread("sample", { text: "x" }, {}, undefined, controller.signal);
    expect(signal?.aborted).toBe(true);
  });
});
