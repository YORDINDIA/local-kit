import type { CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Heart, Image as ImageIcon, LockKeyhole, ShieldCheck, Star } from "lucide-react";
import type { CategoryId, RecentFileRecord, ToolSpec } from "../../core/types";
import { asset } from "../../core/routes";
import { registry } from "../lib/bridge";
import { toolIcon } from "../lib/categoryMeta";
import { useApp } from "../lib/context";
import { bytes, fileExtension, timeAgo } from "../lib/format";
import { AccentHeading, CategoryBadge, CoverArt, SectionHead, StatStrip, ToolRow } from "../components/Primitives";
import { UniversalDrop } from "../components/UniversalDrop";

export function Home() {
  const api = registry();
  const categories = api.CATEGORY_META;
  const activeCategoryCount = categories.filter((c) => c.count > 0).length;
  const { t, navigate, favorites, recentFiles, locale, openTool, toggleFavorite, setHandoff } = useApp();
  const resolve = (id: string) => api.findTool(id) ?? api.TOOLS.find((tool) => tool.id === id);
  const quick = (api.FEATURED_IDS.length ? api.FEATURED_IDS : ["image-compress", "json-studio", "regex-tester", "pdf-merge", "word-counter", "qr-generator", "color-tools", "unit-converter"])
    .map(resolve).filter(Boolean) as ToolSpec[];
  const quickTools = [...quick, ...api.TOOLS.filter((tool) => tool.quick && !quick.includes(tool))].slice(0, 12);
  const mostUsed = (api.MOST_USED_IDS.length >= 16 ? api.MOST_USED_IDS : [
    ...api.MOST_USED_IDS,
    "pdf-to-text", "image-to-pdf", "case-converter", "url-encoder",
  ]).map(resolve).filter(Boolean) as ToolSpec[];
  const favoriteTools = favorites.map(resolve).filter(Boolean) as ToolSpec[];
  const showcaseIds: CategoryId[] = ["images", "developer", "pdf"];

  const reopenRecentFile = async (record: RecentFileRecord) => {
    if (record.blob) {
      const file = new File([record.blob], record.name, { type: record.type || record.blob.type || "application/octet-stream" });
      const textLike = /\.(txt|md|csv|tsv|json|jsonl|ya?ml|js|jsx|ts|tsx|py|css|html|xml|log)$/i.test(file.name) || file.type.startsWith("text/");
      let text: string | undefined;
      if (textLike) {
        try { text = await file.text(); } catch { text = undefined; }
      }
      setHandoff({ files: [file], text, source: "picker", at: Date.now() });
    }
    openTool(record.toolId === "home" ? "file-inspector" : record.toolId);
  };

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow micro"><span className="pulse-dot" /> {t("home.eyebrow")} · {t("status.ready")}</p>
          <AccentHeading as="h1" className="display-xl">{t("home.heroTitle")}</AccentHeading>
          <p className="lede">{t("home.lede")}</p>
          <div className="hero__actions">
            <button className="btn btn--primary" onClick={() => navigate("/developer")}>
              {t("home.browseTools", { count: api.TOOLS.length })} <ArrowRight className="icon-flip" size={16} />
            </button>
            <button className="btn btn--quiet" onClick={() => navigate("/favorites")}>
              {t("home.yourTools")} <Star size={15} />
            </button>
          </div>
        </div>
        <figure className="hero__workbench card graph-paper">
          <img src={asset("/art/hero.webp")} alt="" decoding="async" />
          <figcaption className="hero__workbench-foot">
            <span className="pulse-dot" />
            <span className="micro">{t("home.localByDesign")} · {t("home.noAccountNoUpload")}</span>
          </figcaption>
        </figure>
      </section>

      <section className="section section--drop">
        <UniversalDrop />
      </section>

      <section className="section section--tight" aria-label="Workspace numbers">
        <StatStrip items={[
          { value: String(api.TOOLS.length), label: t("common.tools") },
          { value: String(activeCategoryCount), label: t("nav.categories") },
          { value: "0", label: "Uploads" },
        ]} />
      </section>

      <section className="section">
        <SectionHead
          title={t("home.pickCategory")}
          detail={t("home.pickCategoryDetail")}
          action={<button className="link" onClick={() => navigate("/settings")}>{t("home.setDefaults")} <ArrowUpRight className="icon-flip" size={13} /></button>}
        />
        <div className="chip-row">
          {categories.map((category) => (
            <button key={category.id} className="chip" onClick={() => navigate(`/${category.id}`)}>
              <span className="rail-dot" style={{ background: category.accent }} />
              {category.label}<span className="faint tnum">{category.count}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHead
          title={t("home.quick")}
          detail={t("home.quickActionsDetail")}
          action={<span className="swipe-hint micro" aria-hidden="true">Swipe to browse <ArrowRight className="icon-flip" size={12} /></span>}
        />
        <div className="quick-grid">
          {quickTools.map((tool, index) => {
            const Icon = toolIcon(tool);
            return (
              <button
                key={tool.id}
                data-qa="card-lift" className={`quick-card card card--lift${tool.featured ? " is-featured" : ""}`}
                onClick={() => openTool(tool.id)}
              >
                <span className="quick-card__index micro">{String(index + 1).padStart(2, "0")}</span>
                <span className="quick-card__icon"><Icon size={17} /></span>
                <strong className="tile-title">{tool.name}</strong>
                <span className="muted">{tool.description}</span>
                <span className="quick-card__foot micro">{t("action.open")} <ArrowUpRight className="icon-flip" size={12} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="section">
        <SectionHead title={t("home.recent")} detail={t("home.recentFilesDetail")} />
        {recentFiles.length ? (
          <div className="recent-files card">
            {recentFiles.slice(0, 6).map((record) => (
              <div className="recent-file" key={record.id}>
                <span className="recent-file__thumb">
                  {record.thumb ? <img src={record.thumb} alt="" /> : <ImageIcon size={18} />}
                </span>
                <span className="recent-file__body">
                  <strong>{record.name}</strong>
                  <span className="micro">{fileExtension(record.name)} · {bytes(record.size)} · {timeAgo(record.openedAt, locale)}{record.blob ? " · Saved copy" : ""}</span>
                </span>
                <CategoryBadge id={(registry().findTool(record.toolId)?.category ?? "images") as CategoryId} />
                <button className="btn btn--quiet btn--sm" onClick={() => void reopenRecentFile(record)}>{t("home.reopen")} <ArrowUpRight className="icon-flip" size={13} /></button>
              </div>
            ))}
          </div>
        ) : (
          <div className="recent-files recent-files--empty card">
            <span className="recent-files__empty-icon"><BookOpen size={20} /></span>
            <div><strong>No recent files yet</strong><p className="muted">Drop a file above. Its name and thumbnail appear here, never its contents.</p></div>
            <button className="btn btn--quiet btn--sm" onClick={() => navigate("/recent")}>See recent tools</button>
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead
          title={t("home.yourTools")}
          detail="Favorites stay in this browser. Nothing is synced."
          action={<button className="link" onClick={() => navigate("/favorites")}>All {t("nav.favorites").toLowerCase()} <ArrowUpRight className="icon-flip" size={13} /></button>}
        />
        {favoriteTools.length ? (
          <div className="your-tools card">
            {favoriteTools.slice(0, 5).map((tool) => <ToolRow key={tool.id} tool={tool} showCategory pinned />)}
          </div>
        ) : (
          <div className="your-tools your-tools--empty card">
            <div className="your-tools__heart"><Heart size={22} /></div>
            <div><strong className="tile-title">Star a tool to keep it close</strong><p className="muted">Favorites appear here and in the rail. Clear them any time in Settings.</p></div>
            <div className="your-tools__suggest">
              {quickTools.slice(0, 3).map((tool) => (
                <button key={tool.id} className="chip" onClick={() => toggleFavorite(tool.id)}><Star size={13} /> {tool.name}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead
          title={t("home.mostUsed")}
          detail="Sixteen tools people open again and again."
          action={<button className="link" onClick={() => navigate("/recent")}>{t("nav.recent")} <ArrowUpRight className="icon-flip" size={13} /></button>}
        />
        <div className="most-used">
          {mostUsed.slice(0, 16).map((tool, index) => (
            <button key={tool.id} data-qa="card-lift" className="most-used__item card--lift" onClick={() => openTool(tool.id)}>
              <span className="micro tnum">{String(index + 1).padStart(2, "0")}</span>
              <strong>{tool.name}</strong>
              <span className="muted">{registry().CATEGORY_META.find((category) => category.id === tool.category)?.label ?? tool.category}</span>
              <ArrowUpRight className="icon-flip" size={15} />
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHead
          title={t("home.browse")}
          detail={`${categories.length} folders, each with its own set of local tools.`}
          action={<span className="swipe-hint micro" aria-hidden="true">Swipe folders <ArrowRight className="icon-flip" size={12} /></span>}
        />
        <div className="folder-grid">
          {categories.map((category) => (
            <button key={category.id} className="folder-card" onClick={() => navigate(`/${category.id}`)} style={{ "--tint": category.tint } as CSSProperties}>
              <CoverArt category={category.id} label={category.label} />
              <div className="folder-card__body">
                <span className="micro tnum">{String(category.index + 1).padStart(2, "0")} / {categories.length}</span>
                <strong className="tile-title">{category.label}</strong>
                <span className="muted">{category.description}</span>
                <span className="folder-card__foot micro"><span className="tnum">{category.count}</span> {t("common.tools").toLowerCase()} <ArrowRight className="icon-flip" size={13} /></span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHead title="Category showcases" detail="A closer look at three busy folders." />
        <div className="showcase-grid">
          {showcaseIds.map((id) => {
            const category = categories.find((item) => item.id === id)!;
            const tools = api.toolsForCategory(id).filter((tool) => tool.popular || tool.featured).slice(0, 4);
            return (
              <article className="showcase card" key={id} style={{ background: category.tint }}>
                <header>
                  <span className="micro">{category.label} · showcase</span>
                  <h3 className="tile-title">Popular in {category.label}</h3>
                  <p>{category.description}</p>
                </header>
                <ul>
                  {tools.map((tool) => (
                    <li key={tool.id}><button onClick={() => openTool(tool.id)}>{tool.name}<ArrowUpRight className="icon-flip" size={14} /></button></li>
                  ))}
                </ul>
                <button className="link" onClick={() => navigate(`/${id}`)}>Open folder <ArrowRight className="icon-flip" size={13} /></button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section privacy-band">
        <div className="privacy-band__copy">
          <p className="micro"><LockKeyhole size={13} /> {t("home.privacyBand")}</p>
          <AccentHeading as="h2">{t("pages.privacyTitle")}</AccentHeading>
          <p className="lede">{t("home.privacyBody")}</p>
          <button className="btn btn--quiet" onClick={() => navigate("/privacy")}>{t("home.privacyLink")} <ArrowUpRight className="icon-flip" size={15} /></button>
        </div>
        <div className="privacy-band__marks">
          {["No uploads", "No sign-up", "No tracking", "Optional local history"].map((label) => (
            <span key={label}><ShieldCheck size={16} /> {label}</span>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <button className="wordmark" onClick={() => navigate("/")}>local<i>.</i>kit</button>
        <span className="micro">{t("home.footer")}</span>
        <nav aria-label="Footer">
          <button className="link" onClick={() => navigate("/privacy")}>{t("nav.privacy")}</button>
          <button className="link" onClick={() => navigate("/settings")}>{t("nav.settings")}</button>
          <button className="link" onClick={() => navigate("/contact")}>{t("nav.contact")}</button>
          <button className="link" onClick={() => navigate("/shortcuts")}>{t("nav.shortcuts")}</button>
        </nav>
      </footer>
    </>
  );
}
