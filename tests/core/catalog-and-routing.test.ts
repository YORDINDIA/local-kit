// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { findTool, TOOLS } from "../../src/core/registry";
import { isWorkerSafe, mergedOptions, runTool, usesMainThread } from "../../src/core/runner";
import * as workerClient from "../../src/core/worker/client";
import { getSurface, registerSurface, surfaceManagesOptions, type FeatureSurface } from "../../src/core/ui-contract";
import { DICTIONARIES, SUPPORTED_LOCALES, isRTL, t } from "../../src/core/i18n";

describe("ui-contract managesOptions", () => {
  it("supports static managesOptions property and registerSurface metadata", () => {
    const Plain: FeatureSurface = () => null;
    const WithProp: FeatureSurface = () => null;
    WithProp.managesOptions = true;
    const WithMeta: FeatureSurface = () => null;

    registerSurface("test-plain", Plain);
    registerSurface("test-prop", WithProp);
    registerSurface("test-meta", WithMeta, { managesOptions: true });

    expect(surfaceManagesOptions(undefined)).toBe(false);
    expect(surfaceManagesOptions(getSurface("test-plain"))).toBe(false);
    expect(surfaceManagesOptions(getSurface("test-prop"))).toBe(true);
    expect(surfaceManagesOptions(getSurface("test-meta"))).toBe(true);
  });
});

describe("catalog input/accepts rules and option schemas", () => {
  it("routes file and multi-file tools with accurate input and accepts", () => {
    expect(findTool("pdf-to-images")).toMatchObject({ input: "file", accepts: ["application/pdf"] });
    expect(findTool("extract-audio")).toMatchObject({ input: "file", accepts: ["video/*"] });
    expect(findTool("gif-maker-media")).toMatchObject({ input: "files", accepts: ["image/*"], multiple: true });
    expect(findTool("gif-frames")).toMatchObject({ input: "file", accepts: ["image/gif"] });
    expect(findTool("exif-viewer")).toMatchObject({ input: "file", accepts: ["image/*"] });
    expect(findTool("exif-remover")).toMatchObject({ input: "file", accepts: ["image/*"] });
    expect(findTool("text-favicon")?.input).toBe("text");
    expect(findTool("mime-lookup")?.input).toBe("text");
  });

  it("wires real option keys for previously underspecified and input:none tools", () => {
    const expectedKeys: Record<string, string[]> = {
      "unit-converter": ["dimension", "value", "from", "to"],
      "length-converter": ["value", "from", "to"],
      "temperature-converter": ["value", "from", "to"],
      "percentage-calculator": ["a", "b"],
      "loan-calculator": ["principal", "rate", "years"],
      "time-calculator": ["hours", "minutes", "seconds", "operation"],
      "date-difference": ["from", "to"],
      "timezone-converter": ["time", "zones"],
      "border-radius": ["tl", "tr", "br", "bl", "unit"],
      "glassmorphism-generator": ["blur", "opacity", "radius", "borderColor", "background"],
      "code-to-image": ["code", "title", "width", "height", "padding", "fontSize", "background", "accent"],
      "scientific-calculator": ["operation", "x", "y", "degrees"],
      "quadratic-solver": ["a", "b", "c"],
      "bmi-calculator": ["heightCm", "weightKg"],
      "calorie-calculator": ["weightKg", "heightCm", "age", "sex", "activity", "goal"],
      "tone-generator": ["frequency", "duration", "waveform", "amplitude", "sampleRate"],
      "binaural-beats": ["leftFrequency", "beatFrequency", "duration", "amplitude", "sampleRate"],
      "background-generator": ["style", "width", "height", "colors", "angle", "noise"],
      "css-noise-generator": ["type", "frequency", "octaves", "seed", "opacity"],
      "font-pairing": ["index"],
      "totp-generator": ["secret", "issuer", "label", "digits", "period", "algorithm", "counter"],
      "text-favicon": ["background", "foreground", "radius"],
      "placeholder-image": ["width", "height", "text", "format", "background", "color", "quality"],
      "qr-generator": ["mode", "size", "format", "errorCorrection"],
      "wifi-qr": ["ssid", "password", "encryption", "hidden", "size"],
      "invoice-generator": ["number", "date", "dueDate", "from", "to", "items", "currency", "taxRate", "discount", "notes", "footer"],
      "stopwatch": ["elapsedMs", "laps"],
      "timer": ["minutes", "seconds", "alarm"],
      "pomodoro-timer": ["focus", "shortBreak", "longBreak", "cycles"],
      "uuid-generator": ["version", "howMany"],
      "nanoid-generator": ["howMany", "length", "alphabet"],
      "http-status": ["query"],
      "mime-lookup": [],
    };

    for (const [id, keys] of Object.entries(expectedKeys)) {
      const spec = findTool(id);
      expect(spec, `Missing tool ${id}`).toBeDefined();
      const actual = (spec?.options ?? []).map((o) => o.key);
      for (const k of keys) {
        expect(actual, `${id} missing option ${k}`).toContain(k);
      }
    }

    const noInputNoOpts = TOOLS.filter((tool) => tool.input === "none" && !(tool.options?.length)).map((tool) => tool.id);
    expect(noInputNoOpts.sort()).toEqual([
      "ascii-table",
      "browser-info",
      "css-shadow",
      "keyboard-tester",
      "lorem-ipsum",
      "mock-csv",
      "mock-data-generator",
      "mock-json",
      "text-shadow-generator",
    ]);
  });

  it("executes unit, finance, math, health, and time aliases with their registry defaults", async () => {
    const unitResult = await runTool(findTool("length-converter")!, { options: { value: 2, from: "km", to: "m" } });
    expect((unitResult.json as { result: number }).result).toBe(2000);

    const tempResult = await runTool(findTool("temperature-converter")!, { options: { value: 100, from: "c", to: "f" } });
    expect((tempResult.json as { result: number }).result).toBe(212);

    const pctResult = await runTool(findTool("percentage-calculator")!, { options: { a: 200, b: 15 } });
    expect((pctResult.json as { result: number }).result).toBe(30);

    const bmiResult = await runTool(findTool("bmi-calculator")!, { options: { heightCm: 180, weightKg: 81 } });
    expect((bmiResult.json as { bmi: number }).bmi).toBe(25);

    const quadResult = await runTool(findTool("quadratic-solver")!, { options: { a: 1, b: -5, c: 6 } });
    expect((quadResult.json as { roots: number[] }).roots).toEqual([3, 2]);
  });
});

describe("runner Web Worker routing", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("classifies pure vs DOM-dependent implementations accurately", () => {
    expect(isWorkerSafe("json-studio")).toBe(true);
    expect(isWorkerSafe("unit-converter")).toBe(true);
    expect(isWorkerSafe("compound-interest")).toBe(true);
    expect(isWorkerSafe("tone-generator")).toBe(true);
    expect(isWorkerSafe("pdf-merge")).toBe(true);

    expect(usesMainThread("qr-generator")).toBe(true);
    expect(usesMainThread("qr-scanner")).toBe(true);
    expect(usesMainThread("totp-generator")).toBe(true);
    expect(usesMainThread("social-image-maker")).toBe(true);
    expect(usesMainThread("audio-trimmer")).toBe(true);
    expect(usesMainThread("video-inspector")).toBe(true);
    expect(usesMainThread("pdf-to-images")).toBe(true);
    expect(usesMainThread("text-to-pdf")).toBe(true);
  });

  it("dispatches worker-safe tools via runInWorker when worker execution is supported", async () => {
    vi.spyOn(workerClient, "supportsWorkerExecution").mockReturnValue(true);
    const workerSpy = vi.spyOn(workerClient, "runInWorker").mockResolvedValue({ text: "from-worker" });

    const spec = findTool("json-formatter")!;
    const controller = new AbortController();
    const onProgress = vi.fn();
    const result = await runTool(spec, { text: '{"a":1}', options: { indent: "4" } }, {
      signal: controller.signal,
      onProgress,
    });

    expect(result.text).toBe("from-worker");
    expect(workerSpy).toHaveBeenCalledTimes(1);
    expect(workerSpy).toHaveBeenCalledWith(
      "json-studio",
      expect.objectContaining({
        text: '{"a":1}',
        options: mergedOptions(spec, { options: { indent: "4" } }),
      }),
      spec,
      onProgress,
      controller.signal,
    );
  });

  it("keeps DOM-dependent tools on the main thread even when workers are supported", async () => {
    vi.spyOn(workerClient, "supportsWorkerExecution").mockReturnValue(true);
    const workerSpy = vi.spyOn(workerClient, "runInWorker");

    const spec = findTool("user-agent")!;
    const result = await runTool(spec, {
      text: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0.0.0 Safari/537.36",
    });

    expect(workerSpy).not.toHaveBeenCalled();
    expect((result.json as { browser: string }).browser).toBe("Chrome");
  });
});

describe("expanded i18n dictionaries", () => {
  it("provides complete translations for all 8 locales with valid placeholders and Arabic RTL", () => {
    const enKeys = Object.keys(DICTIONARIES.en);
    expect(enKeys.length).toBeGreaterThanOrEqual(220);

    for (const locale of SUPPORTED_LOCALES) {
      for (const key of enKeys) {
        const value = DICTIONARIES[locale][key];
        expect(typeof value, `${locale}.${key}`).toBe("string");
        expect(value.trim().length, `${locale}.${key} empty`).toBeGreaterThan(0);
        if (DICTIONARIES.en[key].includes("{count}")) {
          expect(value, `${locale}.${key} missing {count}`).toContain("{count}");
        }
      }
    }

    expect(isRTL("ar")).toBe(true);
    expect(t("home.browseTools", "ar", { count: 546 })).toContain("546");
    expect(t("pages.privacyTitle", "ar")).toMatch(/[\u0600-\u06FF]/);
  });
});
