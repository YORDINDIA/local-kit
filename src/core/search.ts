// Weighted, diacritic-insensitive search across tools, categories, recent
// files and navigation. Results are capped at 40 items.

import { href } from "./routes";
import { t } from "./i18n";
import type { CategoryId, CategoryMeta, RecentFileRecord, ToolSpec } from "./types";

export const MAX_RESULTS = 40;

export type SearchGroupId =
  | "favorites" | "recent" | "navigation" | "categories" | "recentFiles" | "tools";

export type SearchItemKind = "tool" | "category" | "page" | "file" | "action";

export interface SearchItem {
  id: string;
  group: SearchGroupId;
  label: string;
  subtitle?: string;
  href?: string;
  toolId?: string;
  categoryId?: CategoryId;
  kind: SearchItemKind;
  score: number;
  data?: unknown;
}

export interface SearchGroup {
  id: SearchGroupId;
  label: string;
  items: SearchItem[];
}

export interface SearchContext {
  tools: ToolSpec[];
  categories: CategoryMeta[];
  favorites?: string[];
  recentTools?: string[];
  recentFiles?: RecentFileRecord[];
  locale?: string;
  limit?: number;
  actions?: Array<{ id: string; label: string; hint?: string }>;
}

export interface SearchResults {
  groups: SearchGroup[];
  items: SearchItem[];
  total: number;
}

const GROUP_ORDER: SearchGroupId[] = [
  "favorites", "recent", "navigation", "categories", "recentFiles", "tools",
];

/** Strip accents and fold case. Keeps letters from every script. */
export function normalizeText(text: string): string {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .trim();
}

export function tokenize(query: string): string[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  const tokens = normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  // CJK runs have no spaces. Add overlapping bigrams so partial matches work.
  const runs = normalized.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu) ?? [];
  for (const run of runs) {
    for (let index = 0; index + 1 < run.length; index += 1) {
      tokens.push(run.slice(index, index + 2));
    }
  }
  return [...new Set(tokens)].slice(0, 16);
}

function scoreField(text: string, tokens: string[], weight: number): number {
  if (!tokens.length) return 0;
  const normalized = normalizeText(text);
  if (!normalized) return 0;
  const words = normalized.split(/\s+/);
  let score = 0;
  for (const token of tokens) {
    if (!normalized.includes(token)) continue;
    let part = weight;
    if (normalized.startsWith(token)) part += weight * 0.6;
    if (words.includes(token)) part += weight * 0.4;
    score += part;
  }
  if (tokens.length > 1 && normalized.includes(tokens.join(" "))) score += weight;
  return score;
}

function prominence(tool: ToolSpec): number {
  return (tool.featured ? 2 : 0) + (tool.popular ? 1.5 : 0) + (tool.quick ? 1 : 0);
}

function byScore(a: { score: number }, b: { score: number }): number {
  return b.score - a.score;
}

export function scoreTool(tool: ToolSpec, tokens: string[]): number {
  if (!tokens.length) return prominence(tool);
  const idWords = String(tool.id || "").replace(/[-_/]+/g, " ");
  let score = scoreField(tool.name, tokens, 10);
  score += scoreField(idWords, tokens, 7);
  score += scoreField((tool.keywords ?? []).join(" "), tokens, 5);
  score += scoreField(tool.description, tokens, 3);
  score += scoreField(tool.category, tokens, 2);
  score += scoreField(tool.action ?? "", tokens, 2);
  // Prominence breaks ties only for tools that actually matched the query.
  if (score > 0) {
    if (tool.featured) score += 1.5;
    if (tool.popular) score += 1;
    if (tool.quick) score += 0.5;
  }
  return score;
}

/** Return tools sorted by relevance with no silent fallback or echo. */
export function rankTools(query: string, tools: ToolSpec[]): ToolSpec[] {
  const tokens = tokenize(query);
  if (!tokens.length) {
    return [...tools].sort((a, b) => prominence(b) - prominence(a) || a.name.localeCompare(b.name));
  }
  return tools
    .map((tool) => ({ tool, score: scoreTool(tool, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || prominence(b.tool) - prominence(a.tool) || a.tool.name.localeCompare(b.tool.name))
    .map((entry) => entry.tool);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

function toolItem(tool: ToolSpec, score: number, group: SearchGroupId, locale: string): SearchItem {
  return {
    id: `tool:${tool.id}`,
    group,
    label: tool.name,
    subtitle: tool.description,
    href: href(`/tools/${tool.id}`, locale),
    toolId: tool.id,
    kind: "tool",
    score,
    data: tool,
  };
}

const NAV_PAGES: Array<{ id: string; key: string; path: string; terms: string }> = [
  { id: "home", key: "nav.home", path: "/", terms: "home start index" },
  { id: "recent", key: "nav.recent", path: "/recent", terms: "recent history files" },
  { id: "favorites", key: "nav.favorites", path: "/favorites", terms: "favorites starred saved" },
  { id: "settings", key: "nav.settings", path: "/settings", terms: "settings preferences language theme" },
  { id: "privacy", key: "nav.privacy", path: "/privacy", terms: "privacy local data" },
  { id: "contact", key: "nav.contact", path: "/contact", terms: "contact help support" },
  { id: "shortcuts", key: "nav.shortcuts", path: "/shortcuts", terms: "shortcuts keyboard keys" },
];

function navigationItems(tokens: string[], locale: string): SearchItem[] {
  return NAV_PAGES.map((page) => {
    const label = t(page.key, locale);
    const score = tokens.length
      ? scoreField(label, tokens, 8) + scoreField(page.terms, tokens, 4)
      : 1;
    return {
      id: `page:${page.id}`,
      group: "navigation" as const,
      label,
      subtitle: page.terms,
      href: href(page.path, locale),
      kind: "page" as const,
      score,
      data: page.id,
    };
  }).filter((item) => item.score > 0);
}

function categoryItems(categories: CategoryMeta[], tokens: string[], locale: string): SearchItem[] {
  return categories.map((category) => {
    const score = tokens.length
      ? scoreField(category.label, tokens, 9) + scoreField(category.description, tokens, 3) + scoreField(category.id, tokens, 5)
      : 1;
    return {
      id: `category:${category.id}`,
      group: "categories" as const,
      label: category.label,
      subtitle: category.description,
      href: href(`/${category.id}`, locale),
      categoryId: category.id,
      kind: "category" as const,
      score,
      data: category,
    };
  }).filter((item) => item.score > 0);
}

function fileItems(files: RecentFileRecord[], tokens: string[], locale: string): SearchItem[] {
  return files.map((file) => {
    let score = tokens.length
      ? scoreField(file.name, tokens, 9) + scoreField(`${file.type} ${file.format} ${file.kind}`, tokens, 4)
      : 1;
    if (tokens.length && file.toolId) score += scoreField(file.toolId.replace(/-/g, " "), tokens, 3);
    return {
      id: `file:${file.id}`,
      group: "recentFiles" as const,
      label: file.name,
      subtitle: `${file.format.toUpperCase()} · ${formatBytes(file.size)}`,
      href: href(`/tools/${file.toolId}`, locale),
      toolId: file.toolId,
      kind: "file" as const,
      score,
      data: file,
    };
  }).filter((item) => item.score > 0);
}

/**
 * Search tools, categories, recent files and navigation.
 * Groups appear in a fixed order; empty groups are omitted.
 */
export function searchAll(query: string, ctx: SearchContext): SearchResults {
  const locale = ctx.locale || "en";
  const tokens = tokenize(query);
  const limit = Math.min(MAX_RESULTS, Math.max(1, ctx.limit ?? MAX_RESULTS));
  const tools = ctx.tools ?? [];
  const favorites = ctx.favorites ?? [];
  const recentTools = ctx.recentTools ?? [];
  const byId = new Map(tools.map((tool) => [tool.id, tool]));

  const favoriteItems = favorites
    .map((id) => byId.get(id))
    .filter((tool): tool is ToolSpec => Boolean(tool))
    .map((tool) => toolItem(tool, tokens.length ? scoreTool(tool, tokens) + 4 : 1, "favorites", locale))
    .filter((item) => item.score > 0);
  const recentItems = recentTools
    .map((id) => byId.get(id))
    .filter((tool): tool is ToolSpec => Boolean(tool))
    .map((tool) => toolItem(tool, tokens.length ? scoreTool(tool, tokens) + 3 : 1, "recent", locale))
    .filter((item) => item.score > 0);
  const promoted = new Set([...favorites, ...recentTools]);
  const ranked = tokens.length
    ? rankTools(query, tools)
    : [...tools].sort((a, b) => prominence(b) - prominence(a) || a.name.localeCompare(b.name));
  const toolItems = ranked
    .filter((tool) => !promoted.has(tool.id))
    .slice(0, tokens.length ? limit : 12)
    .map((tool) => toolItem(tool, tokens.length ? scoreTool(tool, tokens) : 1 + prominence(tool), "tools", locale));

  const actionItems = (ctx.actions ?? []).map((action) => ({
    id: `action:${action.id}`,
    group: "navigation" as const,
    label: action.label,
    subtitle: action.hint,
    kind: "action" as const,
    score: tokens.length ? scoreField(action.label, tokens, 8) + scoreField(action.hint ?? "", tokens, 3) : 1,
    data: action,
  })).filter((item) => item.score > 0);

  const buckets: Record<SearchGroupId, SearchItem[]> = {
    favorites: favoriteItems,
    recent: recentItems,
    navigation: [...actionItems, ...navigationItems(tokens, locale)],
    categories: categoryItems(ctx.categories ?? [], tokens, locale),
    recentFiles: fileItems(ctx.recentFiles ?? [], tokens, locale),
    tools: toolItems,
  };

  let remaining = limit;
  const groups: SearchGroup[] = [];
  for (const id of GROUP_ORDER) {
    if (remaining <= 0) break;
    const items = buckets[id]
      .sort(byScore)
      .slice(0, tokens.length ? remaining : Math.min(remaining, id === "tools" ? 12 : 6));
    if (!items.length) continue;
    groups.push({ id, label: t(`group.${id}`, locale), items });
    remaining -= items.length;
  }

  const items = groups.flatMap((group) => group.items);
  return { groups, items, total: items.length };
}
