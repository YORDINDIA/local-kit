import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import type { CategoryId, InputKind, ToolSpec } from "../../core/types";
import { registry } from "../lib/bridge";
import { toolIcon } from "../lib/categoryMeta";
import { useApp } from "../lib/context";
import { AccentHeading, CoverArt, EmptyState, kindLabel, SectionHead, ToolRow } from "../components/Primitives";

type Sort = "recommended" | "popular" | "recent" | "az";
const SORTS: Array<{ id: Sort; key: string }> = [
  { id: "recommended", key: "category.sort.recommended" },
  { id: "popular", key: "category.sort.popular" },
  { id: "recent", key: "category.sort.recent" },
  { id: "az", key: "category.sort.az" },
];
const KINDS: Array<InputKind | "all"> = ["all", "text", "file", "files", "folder", "none"];

export function CategoryPage({ id }: { id: CategoryId }) {
  const api = registry();
  const meta = api.CATEGORY_META.find((category) => category.id === id) ?? api.CATEGORY_META[0];
  const tools = api.toolsForCategory(id);
  const { navigate, openTool, recentTools, t } = useApp();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recommended");
  const [kind, setKind] = useState<InputKind | "all">("all");

  const featured = tools.filter((tool) => tool.featured).slice(0, 3);
  const popular = tools.filter((tool) => tool.popular).slice(0, 10);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = tools.filter((tool) => {
      if (kind !== "all" && tool.input !== kind) return false;
      if (!needle) return true;
      return `${tool.name} ${tool.description} ${tool.keywords.join(" ")}`.toLowerCase().includes(needle);
    });
    return [...filtered].sort((a, b) => {
      if (sort === "az") return a.name.localeCompare(b.name);
      if (sort === "popular") return Number(Boolean(b.popular)) - Number(Boolean(a.popular)) || b.keywords.length - a.keywords.length;
      if (sort === "recent") return recentTools.indexOf(b.id) - recentTools.indexOf(a.id) || 0;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(Boolean(b.popular)) - Number(Boolean(a.popular)) || a.name.localeCompare(b.name);
    });
  }, [tools, query, kind, sort, recentTools]);

  return (
    <>
      <section className="category-hero card" style={{ "--tint": meta?.tint, "--accent": meta?.accent } as CSSProperties}>
        <button className="back-link" onClick={() => navigate("/")}><ArrowLeft className="icon-flip" size={15} /> {t("category.allTools")}</button>
        <div className="category-hero__grid">
          <div>
            <p className="micro eyebrow">{t("nav.categories")} / {String((meta?.index ?? 0) + 1).padStart(2, "0")}</p>
            <AccentHeading as="h1">{`${meta?.label ?? id} tools`}</AccentHeading>
            <p className="lede">{meta?.description}</p>
            <div className="category-hero__meta micro">
              <span className="pulse-dot" />
              {t("category.localProcessing")}
              <span>·</span>
              {t("category.toolsInFolder", { count: tools.length })}
            </div>
          </div>
          <CoverArt category={id} label={meta?.label ?? id} className="folder--large" />
        </div>
      </section>

      {tools.length === 0 ? (
        <section className="section">
          <EmptyState
            icon={<Sparkles size={22} />}
            title={t("category.emptyTitle")}
            detail={t("category.emptyDetail")}
            action={<button className="btn btn--primary btn--sm" onClick={() => navigate("/images")}>{t("nav.browseAll")} <ArrowRight className="icon-flip" size={14} /></button>}
          />
        </section>
      ) : (
        <>
          {featured.length > 0 && (
            <section className="section">
              <SectionHead title={t("category.featuredTitle")} detail={t("category.featuredDetail")} />
              <div className="featured-grid">
                {featured.map((tool, index) => <FeaturedCard key={tool.id} tool={tool} index={index} />)}
              </div>
            </section>
          )}

          {popular.length > 0 && (
            <section className="section">
              <SectionHead title={t("category.popularTitle")} detail={t("category.popularDetail")} />
              <div className="popular-links">
                {popular.map((tool) => (
                  <button key={tool.id} className="popular-link" onClick={() => openTool(tool.id)}>
                    <span>{tool.name}</span><ArrowUpRight className="icon-flip" size={14} />
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="section">
            <SectionHead title={t("category.directoryTitle")} detail={t("category.directoryDetail", { count: tools.length })} />
            <div className="directory card graph-paper">
              <div className="directory__bar">
                <label className="filter-input">
                  <Search size={16} />
                  <span className="sr-only">{t("category.filter")}</span>
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`${t("category.filterPlaceholder")} (${meta?.label ?? id})`} />
                </label>
                <div className="segmented" role="group" aria-label={t("category.sortLabel")}>
                  {SORTS.map((option) => (
                    <button key={option.id} className={sort === option.id ? "is-active" : ""} onClick={() => setSort(option.id)} aria-pressed={sort === option.id}>{t(option.key)}</button>
                  ))}
                </div>
              </div>
              <div className="directory__chips">
                <span className="micro"><SlidersHorizontal size={12} /> {t("category.inputKind")}</span>
                {KINDS.map((value) => (
                  <button key={value} className="chip" aria-pressed={kind === value} onClick={() => setKind(value)}>
                    {value === "all" ? t("common.all") : kindLabel(value)}
                    <span className="faint tnum">{value === "all" ? tools.length : tools.filter((tool) => tool.input === value).length}</span>
                  </button>
                ))}
              </div>
              <div className="directory__list">
                {visible.map((tool, index) => <ToolRow key={tool.id} tool={tool} index={index} />)}
                {visible.length === 0 && (
                  <EmptyState
                    icon={<Search size={22} />}
                    title={t("category.noMatches")}
                    detail={t("category.noMatchesDetail")}
                    action={<button className="btn btn--quiet btn--sm" onClick={() => { setQuery(""); setKind("all"); }}>{t("category.clearFilters")}</button>}
                  />
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}

function FeaturedCard({ tool, index }: { tool: ToolSpec; index: number }) {
  const { openTool, t } = useApp();
  const Icon = toolIcon(tool);
  return (
    <button data-qa="card-lift" className="featured-card card card--lift is-featured" onClick={() => openTool(tool.id)}>
      <span className="featured-card__top">
        <span className="micro tnum">{String(index + 1).padStart(2, "0")}</span>
        <span className="featured-card__mark"><Icon size={18} /></span>
      </span>
      <strong className="tile-title">{tool.name}</strong>
      <span className="muted">{tool.description}</span>
      <span className="featured-card__foot micro">{t("action.open")} <ArrowUpRight className="icon-flip" size={12} /></span>
    </button>
  );
}
