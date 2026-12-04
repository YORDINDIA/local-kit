import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Command, CornerDownLeft, FileText, FolderOpen, Search, Star } from "lucide-react";
import type { CategoryId } from "../../core/types";
import { registry, search, type SearchItem } from "../lib/bridge";
import { useApp } from "../lib/context";

export function CommandPalette() {
  const { favorites, recentTools, recentFiles, locale, setPaletteOpen, openTool, openCategory, navigate, t, prefs } = useApp();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const api = registry();
  const result = useMemo(() => search(query, {
    tools: api.TOOLS,
    categories: api.CATEGORY_META,
    favorites, recentTools, recentFiles, locale, limit: 40,
  }), [query, api, favorites, recentTools, recentFiles, locale]);

  const flat = useMemo(() => result.groups.flatMap((group) => group.items), [result]);
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [activeIndex]);

  const choose = (item: SearchItem | undefined) => {
    if (!item) return;
    setPaletteOpen(false);
    if (item.toolId) openTool(item.toolId);
    else if (item.categoryId) openCategory(item.categoryId as CategoryId);
    else if (item.href) navigate(item.href.replace(/\/$/, ""));
  };

  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => flat.length ? (current + 1) % flat.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => flat.length ? (current - 1 + flat.length) % flat.length : 0);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(flat[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setPaletteOpen(false);
    }
  };

  let index = -1;
  return (
    <div className="palette-backdrop" onMouseDown={() => setPaletteOpen(false)}>
      <div
        data-qa="palette" className="palette"
        role="dialog"
        aria-modal="true"
        aria-label={t("palette.title")}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="palette__input">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={onKey}
            placeholder={t("palette.placeholder")}
            aria-label={t("palette.placeholder")}
            aria-controls="palette-results"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="palette__results" id="palette-results" ref={listRef} role="listbox">
          {result.groups.map((group) => (
            <div className="palette__group" key={group.id}>
              <p className="palette__group-label micro">{group.label}</p>
              {group.items.map((item) => {
                index += 1;
                const itemIndex = index;
                const Icon = item.kind === "category" ? FolderOpen : item.kind === "recentFile" ? FileText : item.group === "favorites" ? Star : FileText;
                return (
                  <button
                    key={`${group.id}-${item.id}`}
                    data-index={itemIndex} data-qa="palette-item"
                    role="option"
                    aria-selected={itemIndex === activeIndex}
                    className={`palette__item${itemIndex === activeIndex ? " is-active" : ""}`}
                    onMouseEnter={() => setActive(itemIndex)}
                    onClick={() => choose(item)}
                  >
                    <span className="palette__item-icon"><Icon size={16} /></span>
                    <span className="palette__item-text">
                      <strong>{item.label}</strong>
                      {item.subtitle && <small>{item.subtitle}</small>}
                    </span>
                    {itemIndex === activeIndex ? <CornerDownLeft className="icon-flip" size={15} /> : <ArrowUpRight className="icon-flip" size={15} />}
                  </button>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <div className="palette__empty">
              <Command size={22} />
              <strong>{t("palette.empty")}</strong>
              <span className="muted">Try a tool name, a category or a page.</span>
            </div>
          )}
        </div>
        <div className="palette__footer micro">
          <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>*</kbd> Theme: {prefs.theme}</span>
        </div>
      </div>
    </div>
  );
}

