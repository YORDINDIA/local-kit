import type { ReactNode } from "react";
import { ArrowUpRight, Check, Star } from "lucide-react";
import type { CategoryId, ToolSpec } from "../../core/types";
import { asset } from "../../core/routes";
import { useApp } from "../lib/context";
import { count } from "../lib/format";
import { registry } from "../lib/bridge";
import { categoryVisual } from "../lib/categoryMeta";

/** One italic accent word per heading. The last word is the accent. */
export function AccentHeading({ children, as: Tag = "h2", className = "" }: {
  children: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const words = children.split(" ");
  const last = words.pop() ?? "";
  return (
    <Tag className={className}>
      {words.length > 0 && <>{words.join(" ")} </>}
      <i>{last}</i>
    </Tag>
  );
}

export function SectionHead({ title, detail, action }: { title: string; detail?: string | null; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <AccentHeading as="h2">{title}</AccentHeading>
        {detail && <p className="muted">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusPulse({ once = false, label }: { once?: boolean; label?: string }) {
  const { t } = useApp();
  return <span className={`pulse-dot${once ? " pulse-dot--once" : ""}`} role="img" aria-label={label ?? t("status.localStatus")} />;
}

export function CoverArt({ category, label, className = "", pinned = false }: {
  category: CategoryId;
  label: string;
  className?: string;
  pinned?: boolean;
}) {
  return (
    <div className={`folder${pinned ? " is-pinned" : ""} ${className}`.trim()} aria-hidden="true">
      <span className="folder__tab" />
      <div className="folder__face">
        <div className="folder__plate">
          <img
            src={asset(`/art/cover-${category}.webp`)}
            alt=""
            loading="lazy"
            decoding="async"
            onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
          />
        </div>
        <span className="folder__grain" />
        <span className="folder__caption cover-label">{label}</span>
      </div>
    </div>
  );
}

export function CategoryBadge({ id, label }: { id: CategoryId; label?: string }) {
  const categories = useCategories();
  const meta = categories.find((category) => category.id === id);
  const visual = categoryVisual(id);
  const tint = meta?.tint ?? visual.tint;
  const accent = visual.accent;
  return (
    <span className="category-badge" style={{ background: tint, color: accent }}>
      <span className="category-badge__dot" style={{ background: accent }} />
      {label ?? meta?.label ?? id}
    </span>
  );
}

function useCategories() { return registry().CATEGORY_META; }

export function kindLabel(kind: ToolSpec["input"], t: (key: string) => string): string {
  switch (kind) {
    case "text": return t("kind.text");
    case "file": return t("kind.file");
    case "files": return t("kind.files");
    case "folder": return t("kind.folder");
    case "camera": return t("kind.camera");
    case "microphone": return t("kind.mic");
    case "screen": return t("kind.screen");
    case "none": return t("kind.none");
  }
}

export function ToolRow({ tool, index, showStar = true, showCategory = false, pinned = false }: {
  tool: ToolSpec;
  index?: number;
  showStar?: boolean;
  showCategory?: boolean;
  pinned?: boolean;
}) {
  const { favorites, toggleFavorite, openTool, t } = useApp();
  const favorite = favorites.includes(tool.id);
  const categories = useCategories();
  const category = categories.find((item) => item.id === tool.category);
  const visual = categoryVisual(tool.category);
  return (
    <div className={`tool-row st-li${pinned ? " is-pinned" : ""}`}>
      {index !== undefined && <span className="tool-row__index tnum">{String(index + 1).padStart(2, "0")}</span>}
      <button className="tool-row__main" onClick={() => openTool(tool.id)}>
        <span className="tool-row__title">
          {tool.name}
          {tool.featured && <span className="tag tag--accent">{t("tag.featured")}</span>}
          {tool.popular && <span className="tag">{t("tag.popular")}</span>}
        </span>
        <span className="tool-row__description">{tool.description}</span>
      </button>
      {showCategory && (
        <span className="category-badge" style={{ background: category?.tint ?? visual.tint, color: visual.accent }}>
          {category?.label ?? tool.category}
        </span>
      )}
      <span className="tool-row__kind micro">{kindLabel(tool.input, t)}</span>
      {showStar && (
        <button
          className={`star-btn${favorite ? " is-starred" : ""}`}
          onClick={() => toggleFavorite(tool.id)}
          aria-label={t(favorite ? "row.removeFavorite" : "row.addFavorite", { name: tool.name })}
          aria-pressed={favorite}
        >
          {favorite ? <Check size={15} /> : <Star size={15} />}
        </button>
      )}
      <button className="row-open" onClick={() => openTool(tool.id)} aria-label={t("row.openNamed", { name: tool.name })}>
        <ArrowUpRight className="icon-flip" size={17} />
      </button>
    </div>
  );
}

export function EmptyState({ icon, title, detail, action, art, artSrc = "/art/empty.webp", heading }: {
  icon: ReactNode;
  title: string;
  detail: string;
  action?: ReactNode;
  art?: boolean;
  artSrc?: string;
  heading?: boolean;
}) {
  return (
    <div className="empty-state card">
      {art && <img className="empty-state__art" src={asset(artSrc)} alt="" />}
      <span className="empty-state__icon">{icon}</span>
      <strong role={heading ? "heading" : undefined} aria-level={heading ? 2 : undefined}>{title}</strong>
      <p className="muted">{detail}</p>
      {action}
    </div>
  );
}

export function StatStrip({ items }: { items: Array<{ value: string; label: string }> }) {
  return (
    <div className="stat-strip">
      {items.map((item) => (
        <div className="stat-strip__item" key={item.label}>
          <strong className="tnum">{item.value}</strong>
          <span className="micro">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function CategoryCount({ value }: { value: number }) {
  return <span className="tnum">{count(value)}</span>;
}
