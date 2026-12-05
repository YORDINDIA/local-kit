// Platform-aware keyboard labels. Functions read navigator.platform at call time so tests can stub it.

export function isApplePlatform(platform?: string): boolean {
  const value = platform ?? (typeof navigator !== "undefined" ? navigator.platform : "");
  return /Mac|iPhone|iPad|iPod/.test(value);
}

/** The modifier key label: the Command glyph on Apple platforms, Ctrl elsewhere. */
export function modifierKey(platform?: string): string {
  return isApplePlatform(platform) ? "⌘" : "Ctrl";
}

/** The search shortcut label shown in the search pill: `⌘K` on Apple, `Ctrl K` elsewhere. */
export function searchShortcut(platform?: string): string {
  return isApplePlatform(platform) ? "⌘K" : "Ctrl K";
}
