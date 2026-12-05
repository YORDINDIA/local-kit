import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowUpRight, ClipboardPaste, Command, CornerDownLeft, FileText, FolderOpen, Search, Star } from "lucide-react";
import type { CategoryId } from "../../core/types";
import { registry, search, type SearchItem } from "../lib/bridge";
import { visibleCategories } from "../lib/catalogCounts";
import { useApp } from "../lib/context";

const FOCUSABLE = 'input:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export function CommandPalette() {
  const { favorites, recentTools, recentFiles, locale, setPaletteOpen, openTool, openCategory, navigate, t, prefs } = useApp();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const api = registry();
  const result = useMemo(() => search(query, {
    tools: api.TOOLS,
    categories: visibleCategories(api.CATEGORY_META),
    favorites, recentTools, recentFiles, locale, limit: 40,
  }), [query, api, favorites, recentTools, recentFiles, locale]);

  // Paste is a fixed command. It shows only when the query matches its label, so Enter on an empty palette still opens the first tool.
  const pasteLabel = t("palette.paste");
  const showPaste = Boolean(query.trim()) && pasteLabel.toLowerCase().includes(query.trim().toLowerCase());
  const flat: Array<SearchItem | "paste"> = [...(showPaste ? ["paste" as const] : []), ...result.groups.flatMap((group) => group.items)];
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  // Remember the element that opened the palette, then return focus to it on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      if (opener && opener !== document.body && document.contains(opener)) opener.focus();
    };
  }, []);
  // An empty query starts on the first tool. A typed query starts on its first result.
  const firstToolIndex = Math.max(0, flat.findIndex((item) => item !== "paste" && Boolean(item.toolId)));
  useEffect(() => { setActive(query.trim() ? 0 : firstToolIndex); }, [query]);
  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [activeIndex]);

  const choose = (item: SearchItem | "paste" | undefined) => {
    if (!item) return;
    if (item === "paste") {
      // The shell reads the clipboard through the same path as Cmd/Ctrl+V. The palette does not read it.
      setPaletteOpen(false);
      window.dispatchEvent(new Event("lk:paste"));
      return;
    }
    setPaletteOpen(false);
    if (item.toolId) openTool(item.toolId);
    else if (item.categoryId) openCategory(item.categoryId as CategoryId);
    else if (item.href) navigate(item.href.replace(/\/$/, ""));
  };

  const onInputKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => flat.length ? (current + 1) % flat.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => flat.length ? (current - 1 + flat.length) % flat.length : 0);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(flat[activeIndex]);
    }
  };

  // Keep Tab and Shift+Tab inside the dialog. Escape closes it from any control.
  const onDialogKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setPaletteOpen(false);
      return;
    }
    if (event.key !== "Tab") return;
    const nodes = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (!nodes.length) return;
    event.preventDefault();
    const current = nodes.indexOf(document.activeElement as HTMLElement);
    const last = nodes.length - 1;
    const next = event.shiftKey
      ? (current <= 0 ? last : current - 1)
      : (current === -1 || current === last ? 0 : current + 1);
    nodes[next].focus();
  };

  let index = showPaste ? 0 : -1;
  return (
    <div className="palette-backdrop" onMouseDown={() => setPaletteOpen(false)}>
      <div
        ref={dialogRef}
        data-qa="palette" className="palette"
        role="dialog"
        aria-modal="true"
        aria-label={t("palette.title")}
        onKeyDown={onDialogKey}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="palette__input">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={onInputKey}
            placeholder={t("palette.placeholder")}
            aria-label={t("palette.placeholder")}
            aria-controls="palette-results"
            aria-activedescendant={flat.length ? `palette-option-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>{t("palette.esc")}</kbd>
        </div>
        <div className="palette__results" id="palette-results" ref={listRef} role="listbox" aria-label={t("palette.results")}>
          {showPaste && (
            <div className="palette__group">
              <p className="palette__group-label micro">{t("palette.actions")}</p>
              <button
                id="palette-option-0"
                data-index={0} data-qa="palette-paste"
                role="option"
                aria-selected={activeIndex === 0}
                className={`palette__item${activeIndex === 0 ? " is-active" : ""}`}
                onMouseEnter={() => setActive(0)}
                onClick={() => choose("paste")}
              >
                <span className="palette__item-icon"><ClipboardPaste size={16} /></span>
                <span className="palette__item-text">
                  <strong>{pasteLabel}</strong>
                </span>
                {activeIndex === 0 ? <CornerDownLeft className="icon-flip" size={15} /> : <ArrowUpRight className="icon-flip" size={15} />}
              </button>
            </div>
          )}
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
                    id={`palette-option-${itemIndex}`}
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
              <span className="muted">{t("palette.emptyHint")}</span>
            </div>
          )}
        </div>
        <div className="palette__footer micro">
          <span><kbd>↑</kbd><kbd>↓</kbd> {t("palette.navigate")}</span>
          <span><kbd>↵</kbd> {t("palette.open")}</span>
          <span><kbd>*</kbd> {t("palette.theme", { theme: prefs.theme })}</span>
        </div>
      </div>
    </div>
  );
}
