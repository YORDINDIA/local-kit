import type { ToolSpec } from "../../core/types";

export type DirectorySort = "recommended" | "popular" | "recent" | "az";

/** Name order. Numeric collation puts "Tool 2" before "Tool 10". */
export function compareNames(a: ToolSpec, b: ToolSpec): number {
  return a.name.localeCompare(b.name, undefined, { numeric: true });
}

/** Position in the recently-used list. Index 0 is the newest. Unused tools rank last. */
function recentRank(id: string, recent: readonly string[]): number {
  const index = recent.indexOf(id);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

/** Newest first. Tools with equal rank (all unused) fall back to name order. */
export function compareRecent(a: ToolSpec, b: ToolSpec, recent: readonly string[]): number {
  const diff = recentRank(a.id, recent) - recentRank(b.id, recent);
  return diff !== 0 ? diff : compareNames(a, b);
}

export function sortDirectory(tools: readonly ToolSpec[], sort: DirectorySort, recent: readonly string[]): ToolSpec[] {
  return [...tools].sort((a, b) => {
    if (sort === "az") return compareNames(a, b);
    if (sort === "popular") {
      return Number(Boolean(b.popular)) - Number(Boolean(a.popular))
        || b.keywords.length - a.keywords.length
        || compareNames(a, b);
    }
    if (sort === "recent") return compareRecent(a, b, recent);
    return Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      || Number(Boolean(b.popular)) - Number(Boolean(a.popular))
      || compareNames(a, b);
  });
}
