import { afterEach, describe, expect, it, vi } from "vitest";
import { isApplePlatform, modifierKey, searchShortcut } from "../../src/ui/lib/platform";

describe("platform keyboard labels", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("shows the Command glyph and the Cmd K pill on Mac", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    expect(modifierKey()).toBe("⌘");
    expect(searchShortcut()).toBe("⌘K");
  });

  it("shows Ctrl and Ctrl K on Win32", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    expect(modifierKey()).toBe("Ctrl");
    expect(searchShortcut()).toBe("Ctrl K");
  });

  it("accepts an explicit platform string", () => {
    expect(isApplePlatform("iPad")).toBe(true);
    expect(isApplePlatform("Linux x86_64")).toBe(false);
    expect(modifierKey("MacIntel")).toBe("⌘");
    expect(searchShortcut("Win32")).toBe("Ctrl K");
  });
});
