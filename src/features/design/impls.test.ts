import { describe, expect, it } from "vitest";
import type { ToolRunContext } from "../../core/types";
import backgroundGenerator from "./background-generator";
import codeToImage from "./code-to-image";
import colorTools from "./color-tools";
import contrastChecker from "./contrast-checker";
import cssShadow from "./css-shadow";
import fontPairing from "./font-pairing";
import pxToRem from "./px-to-rem";

const ctx: ToolRunContext = { signal: new AbortController().signal };

describe("design implementations", () => {
  it("converts colours and builds palettes", async () => {
    const result = await colorTools({ text: "#3366cc", options: {} }, ctx);
    expect(result.text).toContain("OKLCH");
    expect(result.text).toContain("#3366cc");
    const palette = await colorTools({ text: "#3366cc", options: { mode: "palette", harmony: "triadic", count: 6 } }, ctx);
    expect(palette.text).toContain("Harmony: triadic");
    expect(palette.json).toBeDefined();
  });

  it("checks WCAG contrast honestly", async () => {
    const pass = await contrastChecker({ options: { foreground: "#000000", background: "#ffffff" } }, ctx);
    expect(pass.text).toContain("21:1");
    expect(pass.text).toContain("PASS");
    const fail = await contrastChecker({ options: { foreground: "#aaaaaa", background: "#ffffff" } }, ctx);
    expect(fail.text).toContain("FAIL");
  });

  it("dispatches every px-to-rem preset", async () => {
    const modes = ["px-to-rem", "clamp-generator", "viewport-calculator", "grid-calculator",
      "golden-ratio", "number-base-converter", "aspect-ratio", "dpi-calculator", "resolution-calculator"];
    for (const mode of modes) {
      const result = await pxToRem({ text: "255", options: { mode, value: 24 } }, ctx);
      expect(String(result.text).length).toBeGreaterThan(10);
      expect(result.metadata?.mode).toBe(mode);
    }
    const base = await pxToRem({ text: "ff", options: { mode: "number-base-converter", from: 16, to: 10, value: "ff" } }, ctx);
    expect(base.text).toContain("base 10: 255");
  });

  it("dispatches every CSS-shadow preset", async () => {
    const modes = ["css-shadow", "border-radius", "type-scale", "spacing-calculator",
      "text-shadow-generator", "glassmorphism-generator", "neumorphism-generator",
      "neo-brutalism-generator", "css-button-generator", "css-blob-generator", "responsive-font-calculator"];
    for (const mode of modes) {
      const result = await cssShadow({ text: "", options: { mode } }, ctx);
      expect(String(result.text).length).toBeGreaterThan(5);
      expect(result.metadata?.mode).toBe(mode);
    }
  });

  it("inspects fonts and lists pairings", async () => {
    const pairs = await fontPairing({ text: "", options: {} }, ctx);
    expect(pairs.text).toContain("Fraunces");
    await expect(fontPairing({ text: "", options: { mode: "preview" } }, ctx)).rejects.toThrow(/Upload a/);
  });

  it("honours cancellation", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(colorTools({ text: "#fff" }, { signal: controller.signal })).rejects.toThrow();
    await expect(pxToRem({ text: "1" }, { signal: controller.signal })).rejects.toThrow();
  });
});

describe("canvas-backed design implementations (capability gate)", () => {
  it("reports an honest error when no canvas exists", async () => {
    // Node has no OffscreenCanvas and no document; these tools must not fake output.
    await expect(backgroundGenerator({ options: { width: 8, height: 8 } }, ctx)).rejects.toThrow(/canvas|Canvas/);
    await expect(codeToImage({ text: "const a = 1;", options: {} }, ctx)).rejects.toThrow(/canvas|Canvas/);
  });
});
