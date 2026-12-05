import { CATEGORY_IDS, type CategoryId, type CategoryMeta, type ToolSpec } from "../../core/types";

/**
 * Tools that get a public page: a unique id and a category that has a route.
 * Every count on Home and on category pages comes from this rule.
 */
export function publicTools(tools: readonly ToolSpec[]): ToolSpec[] {
  const seen = new Set<string>();
  return tools.filter((tool) => {
    if (!tool.id || seen.has(tool.id)) return false;
    if (!(CATEGORY_IDS as readonly string[]).includes(tool.category)) return false;
    seen.add(tool.id);
    return true;
  });
}

export function publicToolCount(tools: readonly ToolSpec[]): number {
  return publicTools(tools).length;
}

/** Tools listed in one folder, including cross-listed tools (alsoIn). Folder counts sum above the unique total. */
export function folderToolCount(toolsFor: (id: CategoryId) => readonly ToolSpec[], id: CategoryId): number {
  return toolsFor(id).length;
}

/** Categories with at least one tool. Empty categories (Career) stay out of navigation. */
export function visibleCategories(categories: readonly CategoryMeta[]): CategoryMeta[] {
  return categories.filter((category) => category.count > 0);
}

/** Input-kind filters that match at least one tool. "all" always stays. */
export function visibleInputKinds<T extends string>(kinds: readonly T[], tools: readonly Pick<ToolSpec, "input">[]): T[] {
  return kinds.filter((kind) => kind === "all" || tools.some((tool) => tool.input === kind));
}
