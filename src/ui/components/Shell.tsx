import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  BookOpen, Briefcase, Building2, Calculator, ChevronDown, Code2, FileText,
  FolderOpen, Globe2, Heart, Home, Image, Keyboard, Languages, Mail,
  Megaphone, Menu, Moon, Palette, Play, Search, Settings, ShieldCheck, Sun,
  Table2, Type, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CATEGORY_IDS, type CategoryId } from "../../core/types";
import { href as localeHref, LOCALES, navigate as routeNavigate, type Locale } from "../../core/routes";
import { i18n, registry, t as translate } from "../lib/bridge";
import { useApp } from "../lib/context";

const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  images: Image, pdf: FileText, data: Table2, developer: Code2, text: Type,
  design: Palette, career: Briefcase, files: FolderOpen, utilities: Calculator,
  business: Building2, social: Megaphone, security: ShieldCheck, media: Play,
};

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); setOpen(false); }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/* ---------------------------------- rail ---------------------------------- */

export function Rail() {
  const { location, favorites, recentTools, t, navigate } = useApp();
  const categories = registry().CATEGORY_META;
  const currentCategory = location.route.kind === "category" ? location.route.id : null;
  const isActive = (path: string) => {
    if (path === "/") return location.route.kind === "home";
    if (path === "/favorites") return location.route.kind === "page" && location.route.id === "favorites";
    if (path === "/recent") return location.route.kind === "page" && location.route.id === "recent";
    return location.route.kind === "category" && location.route.id === path.slice(1);
  };
  const item = (path: string, label: string, Icon: LucideIcon, badge?: number) => (
    <button
      key={path}
      className={`rail-item${isActive(path) ? " is-active" : ""}`}
      onClick={() => navigate(path)}
      aria-current={isActive(path) ? "page" : undefined}
      title={label}
    >
      <Icon />
      <span>{label}</span>
      {badge ? <em className="rail-item__badge">{badge}</em> : null}
    </button>
  );
  return (
    <aside className="rail" aria-label="Main navigation">
      <button className="rail__brand" onClick={() => navigate("/")} aria-label="local.kit home"><span>l</span></button>
      <div className="rail__scroll">
        <div className="rail__group">
          <p className="rail__label micro">Go</p>
          {item("/", t("nav.home"), Home)}
          {item("/favorites", t("nav.favorites"), Heart, favorites.length)}
          {item("/recent", t("nav.recent"), BookOpen, recentTools.length)}
        </div>
        <div className="rail__group">
          <p className="rail__label micro">Tools</p>
          {CATEGORY_IDS.map((id) => {
            const meta = categories.find((category) => category.id === id);
            const Icon = CATEGORY_ICONS[id];
            return (
              <button
                key={id}
                className={`rail-item${currentCategory === id ? " is-active" : ""}`}
                onClick={() => navigate(`/${id}`)}
                aria-current={currentCategory === id ? "page" : undefined}
                title={`${meta?.label ?? id} tools`}
              >
                <Icon />
                <span>{meta?.label ?? id}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="rail__footer">
        {item("/privacy", t("nav.privacy"), ShieldCheck)}
        {item("/settings", t("nav.settings"), Settings)}
        {item("/contact", t("nav.contact"), Keyboard)}
      </div>
    </aside>
  );
}

/* --------------------------------- top bar -------------------------------- */

export function TopBar({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const { location, locale, t, navigate, setPaletteOpen, setShortcutsOpen } = useApp();
  const lang = usePopover();
  const local = usePopover();
  const crumbs = breadcrumbs(location);
  return (
    <header className="topbar">
      <button className="icon-btn menu-trigger" onClick={onOpenDrawer} aria-label="Open navigation"><Menu size={18} /></button>
      <button className="wordmark" onClick={() => navigate("/")} aria-label="local.kit home">
        local<i>.</i>kit
      </button>
      <span className="divider-slash" aria-hidden="true">/</span>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, index) => (
          <span key={`${crumb.label}-${index}`} style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            {index > 0 && <span className="divider-slash" aria-hidden="true">/</span>}
            {crumb.path && index < crumbs.length - 1
              ? <button className="crumb-prev" onClick={() => navigate(crumb.path!)}>{crumb.label}</button>
              : <strong>{crumb.label}</strong>}
          </span>
        ))}
      </nav>
      <span className="topbar__spacer" />
      <button className="search-pill" onClick={() => setPaletteOpen(true)}>
        <Search size={16} />
        <span>{t("palette.placeholder")}</span>
        <kbd>⌘K</kbd>
      </button>
      <div className="topbar__actions">
        <div className="lang-picker" ref={lang.ref}>
          <button className="icon-btn" onClick={() => lang.setOpen(!lang.open)} aria-label="Language" aria-expanded={lang.open} aria-haspopup="menu">
            <Languages size={17} />
          </button>
          {lang.open && (
            <div className="menu-popover" role="menu">
              <p className="menu-popover__title micro">Language</p>
              <div className="menu-popover__list">
                {LOCALES.map((code) => (
                  <button
                    key={code}
                    className="menu-popover__item"
                    role="menuitemradio"
                    aria-checked={code === locale}
                    onClick={() => { changeLocale(code); lang.setOpen(false); }}
                  >
                    {i18n().LOCALE_LABELS[code] ?? code}
                    <span>{code}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="local-badge" ref={local.ref}>
          <button className="icon-btn" onClick={() => local.setOpen(!local.open)} aria-label="Local processing details" aria-expanded={local.open} aria-haspopup="dialog">
            <span className="pulse-dot" />
          </button>
          {local.open && (
            <div className="menu-popover menu-popover--wide" role="dialog" aria-label="Local processing">
              <p className="menu-popover__title">{t("status.local")} <span className="micro">/ no server</span></p>
              <div className="local-card__row"><ShieldCheck size={18} /><span><strong>{t("status.ready")}</strong><small>Every tool reads your input inside this browser tab. There is no upload endpoint.</small></span></div>
              <div className="local-card__row"><Globe2 size={18} /><span><strong>Offline after first load</strong><small>The shell and cached assets open without a network connection.</small></span></div>
              <div className="local-card__row"><BookOpen size={18} /><span><strong>Optional local metadata</strong><small>Favorites, settings and recent names stay in this browser.</small></span></div>
              <button className="link btn btn--sm" onClick={() => { local.setOpen(false); navigate("/privacy"); }}>Read the privacy note <ChevronDown size={14} /></button>
            </div>
          )}
        </div>
        <button className="icon-btn" onClick={toggleThemeSafe} aria-label="Toggle theme" title="Toggle theme">
          <ThemeIcon />
        </button>
        <button className="icon-btn topbar__shortcuts" onClick={() => setShortcutsOpen(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (Shift + ?)"><Keyboard size={17} /></button>
      </div>
    </header>
  );
}

function ThemeIcon() {
  const { effectiveTheme } = useApp();
  return effectiveTheme === "dark" ? <Sun size={17} /> : <Moon size={17} />;
}

function toggleThemeSafe() {
  window.dispatchEvent(new Event("lk:toggle-theme"));
}

function changeLocale(locale: Locale) {
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (LOCALES.includes(parts[0] as Locale)) parts.shift();
  routeNavigate(`/${parts.join("/")}`, locale);
}

function breadcrumbs(location: ReturnType<typeof useApp>["location"]): Array<{ label: string; path?: string }> {
  const categories = registry().CATEGORY_META;
  const home = { label: "Home", path: "/" };
  if (location.route.kind === "home") return [{ label: "Home" }];
  if (location.route.kind === "category") {
    const id = location.route.id;
    return [home, { label: categories.find((item) => item.id === id)?.label ?? id }];
  }
  if (location.route.kind === "tool") {
    const tool = registry().findTool(location.route.id);
    const category = tool && categories.find((item) => item.id === tool.category);
    return [home, { label: category?.label ?? "Tools", path: `/${tool?.category ?? "images"}` }, { label: tool?.name ?? location.route.id }];
  }
  const label = translate(`nav.${location.route.id}`, location.locale);
  return [home, { label: label === location.route.id ? "Workspace" : label }];
}

/* ------------------------------ mobile pieces ------------------------------ */

export function MobileBar({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const { location, t, navigate, setPaletteOpen } = useApp();
  const items: Array<{ path: string; label: string; icon: LucideIcon; action?: () => void }> = [
    { path: "/", label: t("nav.home"), icon: Home },
    { path: "/favorites", label: t("nav.favorites"), icon: Heart },
    { path: "/recent", label: t("nav.recent"), icon: BookOpen },
    { path: "search", label: t("action.search"), icon: Search, action: () => setPaletteOpen(true) },
    { path: "more", label: "More", icon: Menu, action: onOpenDrawer },
  ];
  return (
    <nav className="bottom-tabs" aria-label="Mobile navigation">
      {items.map(({ path, label, icon: Icon, action }) => {
        const active = location.route.kind === "home" && path === "/"
          || location.route.kind === "page" && path === `/${location.route.id}`;
        return (
          <button key={path} className={`bottom-tabs__item${active ? " is-active" : ""}`} onClick={action ?? (() => navigate(path))} aria-current={active ? "page" : undefined}>
            <Icon /><span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { location, favorites, recentTools, t, navigate } = useApp();
  const categories = registry().CATEGORY_META;
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const go = (path: string) => { navigate(path); onClose(); };
  const item = (path: string, label: string, Icon: LucideIcon, badge?: number) => (
    <button key={path} className={`drawer__item${location.route.kind === "home" && path === "/" || location.route.kind === "page" && path === `/${location.route.id}` ? " is-active" : ""}`} onClick={() => go(path)}>
      <Icon size={17} /><span>{label}</span>{badge ? <small>{badge}</small> : null}
    </button>
  );
  return (
    <>
      <button className="drawer-scrim" onClick={onClose} aria-label="Close navigation" />
      <aside className="drawer" aria-label="All navigation">
        <div className="drawer__head">
          <span className="wordmark">local<i>.</i>kit</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close navigation"><X size={17} /></button>
        </div>
        <div className="drawer__scroll">
          <div className="drawer__group">
            {item("/", t("nav.home"), Home)}
            {item("/favorites", t("nav.favorites"), Heart, favorites.length)}
            {item("/recent", t("nav.recent"), BookOpen, recentTools.length)}
          </div>
          <div className="drawer__group">
            <p className="micro" style={{ padding: "4px 10px 8px" }}>{t("nav.categories")}</p>
            {categories.map((category) => (
              <button key={category.id} className={`drawer__item${location.route.kind === "category" && location.route.id === category.id ? " is-active" : ""}`} onClick={() => go(`/${category.id}`)}>
                <span className="rail-dot" style={{ background: category.accent }} />
                <span>{category.label}</span><small>{category.count}</small>
              </button>
            ))}
          </div>
          <div className="drawer__group">
            {item("/shortcuts", t("nav.shortcuts"), Keyboard)}
            {item("/settings", t("nav.settings"), Settings)}
            {item("/privacy", t("nav.privacy"), ShieldCheck)}
            {item("/contact", t("nav.contact"), Mail)}
          </div>
        </div>
      </aside>
    </>
  );
}

export function BreadcrumbSlash({ children }: { children?: ReactNode }) {
  return <span className="divider-slash" aria-hidden="true">{children ?? "/"}</span>;
}

export { localeHref };
