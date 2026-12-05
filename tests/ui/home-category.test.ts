import { describe, expect, it } from "vitest";
import { CATEGORY_META, TOOLS, toolsForCategory } from "../../src/core/registry";
import type { ToolSpec } from "../../src/core/types";
import { DICTIONARIES } from "../../src/core/i18n";
import { folderToolCount, publicToolCount, publicTools, visibleCategories, visibleInputKinds } from "../../src/ui/lib/catalogCounts";
import { compareRecent, sortDirectory } from "../../src/ui/lib/categorySort";

function tool(id: string, name: string, extra: Partial<ToolSpec> = {}): ToolSpec {
  return {
    id, name, description: "", category: "images", keywords: [], input: "file", impl: "x",
    preview: "image", exports: ["png"], ...extra,
  };
}

describe("public count helper", () => {
  it("counts 546 public tools in the registry", () => {
    expect(publicToolCount(TOOLS)).toBe(546);
  });

  it("drops duplicate ids and tools with an unknown category", () => {
    const tools = [tool("a", "A"), tool("a", "A again"), tool("b", "B", { category: "nope" as ToolSpec["category"] })];
    expect(publicTools(tools).map((t) => t.id)).toEqual(["a"]);
  });

  it("hides categories with zero tools (Career)", () => {
    const visible = visibleCategories(CATEGORY_META);
    expect(visible.some((c) => c.id === "career")).toBe(false);
    expect(visible.every((c) => c.count > 0)).toBe(true);
    expect(visible.length).toBe(CATEGORY_META.length - 1);
  });
});

describe("folder counts", () => {
  it("each folder count equals CATEGORY_META.count", () => {
    for (const category of CATEGORY_META) {
      expect(folderToolCount(toolsForCategory, category.id), category.id).toBe(category.count);
    }
  });

  it("folders sum to 694 because cross-listed tools appear in more than one folder", () => {
    const sum = CATEGORY_META.reduce((total, category) => total + folderToolCount(toolsForCategory, category.id), 0);
    expect(sum).toBe(694);
  });
});

describe("zero-chip filter", () => {
  it("keeps only input kinds that match at least one tool, plus all", () => {
    const tools = [tool("a", "A", { input: "file" }), tool("b", "B", { input: "text" })];
    const kinds = ["all", "text", "file", "files", "folder", "none"] as const;
    expect(visibleInputKinds(kinds, tools)).toEqual(["all", "text", "file"]);
  });

  it("keeps all even when the list is empty", () => {
    expect(visibleInputKinds(["all", "file"] as const, [])).toEqual(["all"]);
  });
});

describe("directory sort comparator", () => {
  const apple = tool("apple", "Apple");
  const banana = tool("banana", "Banana");
  const cherry = tool("cherry", "Cherry");
  const date = tool("date", "Date");

  it("name ascending (A to Z)", () => {
    const sorted = sortDirectory([cherry, apple, date, banana], "az", []);
    expect(sorted.map((t) => t.name)).toEqual(["Apple", "Banana", "Cherry", "Date"]);
  });

  it("recently used: newest first, unused tools last", () => {
    // recent list is stored newest first: cherry was used last, then apple.
    const sorted = sortDirectory([apple, banana, cherry, date], "recent", ["cherry", "apple"]);
    expect(sorted.map((t) => t.id)).toEqual(["cherry", "apple", "banana", "date"]);
  });

  it("compareRecent puts the newest entry before an older one", () => {
    expect(compareRecent(cherry, apple, ["cherry", "apple"])).toBeLessThan(0);
    expect(compareRecent(apple, cherry, ["cherry", "apple"])).toBeGreaterThan(0);
  });

  it("recommended: featured first, then popular, then name", () => {
    const featured = tool("f", "Zed", { featured: true });
    const popular = tool("p", "Mid", { popular: true });
    const sorted = sortDirectory([apple, popular, featured], "recommended", []);
    expect(sorted.map((t) => t.id)).toEqual(["f", "p", "apple"]);
  });

  it("popular: popular first, then keyword count, then name for ties", () => {
    const beta = tool("beta", "Beta", { popular: true, keywords: ["x"] });
    const alpha = tool("alpha", "Alpha", { popular: true, keywords: ["x"] });
    const plain = tool("plain", "Aardvark", { keywords: ["x", "y", "z"] });
    const sorted = sortDirectory([plain, beta, alpha], "popular", []);
    expect(sorted.map((t) => t.id)).toEqual(["alpha", "beta", "plain"]);
  });

  it("popular: equal keyword counts fall back to name order", () => {
    const sorted = sortDirectory([tool("c", "Cedar", { popular: true }), tool("b", "Birch", { popular: true })], "popular", []);
    expect(sorted.map((t) => t.id)).toEqual(["b", "c"]);
  });

  it("returns an empty list for every sort mode", () => {
    for (const mode of ["recommended", "popular", "recent", "az"] as const) {
      expect(sortDirectory([], mode, []), mode).toEqual([]);
    }
  });

  it("numeric names: Tool 2 sorts before Tool 10 in name order", () => {
    const two = tool("t2", "Tool 2");
    const ten = tool("t10", "Tool 10");
    expect(sortDirectory([ten, two], "az", []).map((t) => t.id)).toEqual(["t2", "t10"]);
    expect(sortDirectory([ten, two], "recommended", []).map((t) => t.id)).toEqual(["t2", "t10"]);
    expect(sortDirectory([ten, two], "recent", []).map((t) => t.id)).toEqual(["t2", "t10"]);
  });
});

describe("redesign locale keys", () => {
  const REDESIGN_KEYS = [
    "home.foldersNote", "home.statUploads", "home.savedCopy", "home.noRecentTitle", "home.noRecentBody",
    "home.seeRecentTools", "home.favoritesDetail", "home.starTitle", "home.starBody", "home.mostUsedDetail",
    "home.browseDetail", "category.toolsHeading", "shell.tools", "shell.workspace", "shell.toggleTheme",
    "tag.featured", "tag.popular", "row.addFavorite", "row.removeFavorite", "row.openNamed",
    "shell.expandSidebar", "shell.collapseSidebar", "shell.expand", "shell.collapse",
    "shell.openNav", "shell.breadcrumb", "shell.language", "shell.localProcessing",
    "shell.localToolsBody", "shell.offlineBody", "shell.metaTitle", "shell.metaBody",
    "shell.shortcuts", "shell.shortcutsTitle", "shell.mobileNav", "shell.closeNav",
    "shell.allNav", "palette.esc", "palette.emptyHint", "palette.navigate",
    "palette.open", "palette.theme", "status.localStatus", "kind.text",
    "kind.file", "kind.files", "kind.folder", "kind.camera",
    "kind.mic", "kind.screen", "kind.none", "home.workspaceNumbers",
    "home.footerNav", "home.allFavorites",
  ];
  it("every redesign key exists in all 8 locales and none is removed", () => {
    for (const [locale, dict] of Object.entries(DICTIONARIES)) {
      for (const key of REDESIGN_KEYS) expect(dict[key], `${locale} ${key}`).toBeTruthy();
      expect(dict["home.setDefaults"], `${locale} setDefaults`).toBeUndefined();
    }
  });
});
