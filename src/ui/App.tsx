import { useCallback, useEffect, useMemo, useState } from "react";
import { UploadCloud } from "lucide-react";
import { DEFAULT_PREFERENCES, type CategoryId, type Preferences, type RecentFileRecord } from "../core/types";
import { parsePath, navigate as routeNavigate, type Locale, type ParsedLocation } from "../core/routes";
import { isRTL } from "../core/i18n";
import { initCore, installShortcuts, registry, storage, t as translate } from "./lib/bridge";
import { AppContext, type Handoff } from "./lib/context";
import { collectDroppedFiles } from "./lib/recommend";
import { Rail, TopBar, MobileBar, Drawer } from "./components/Shell";
import { CommandPalette } from "./components/CommandPalette";
import { Home } from "./pages/Home";
import { CategoryPage } from "./pages/Category";
import { ToolWorkspace } from "./pages/ToolWorkspace";
import { ContactPage, PrivacyPage, SavedPage, SettingsPage, ShortcutsDialog, ShortcutsPage } from "./pages/InfoPages";

export default function App() {
  const [location, setLocation] = useState<ParsedLocation>(() => parsePath(window.location.pathname));
  const [coreTick, setCoreTick] = useState(0);
  const [coreReady, setCoreReady] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);
  const [prefs, setPrefsState] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTools, setRecentTools] = useState<string[]>([]);
  const [recentFiles, setRecentFiles] = useState<RecentFileRecord[]>([]);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);

  const locale = location.locale;
  const effectiveTheme: "light" | "dark" = prefs.theme === "system" ? (systemDark ? "dark" : "light") : prefs.theme;

  useEffect(() => {
    void initCore().then(() => {
      setCoreTick((value) => value + 1);
      setCoreReady(true);
    });
    const onPop = () => setLocation(parsePath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    let live = true;
    void Promise.all([storage.prefs(), storage.favorites(), storage.recentTools(), storage.recentFiles()]).then(([loadedPrefs, favs, recent, files]) => {
      if (!live) return;
      setPrefsState({ ...DEFAULT_PREFERENCES, ...loadedPrefs });
      setFavorites(favs);
      setRecentTools(recent);
      setRecentFiles(files);
      setPrefsReady(true);
    });
    return () => { live = false; };
  }, [coreTick]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = effectiveTheme;
    root.dataset.reducedMotion = String(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    root.lang = locale === "zh" ? "zh-CN" : locale;
    root.dir = isRTL(locale) ? "rtl" : "ltr";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", effectiveTheme === "dark" ? "#121110" : "#e8e6e1");
  }, [effectiveTheme, locale]);

  const setPrefs = useCallback((patch: Partial<Preferences>) => {
    setPrefsState((current) => ({ ...current, ...patch }));
    void storage.setPrefs(patch).then((saved) => { if (saved) setPrefsState({ ...DEFAULT_PREFERENCES, ...saved }); });
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs({ theme: effectiveTheme === "dark" ? "light" : "dark" });
  }, [effectiveTheme, setPrefs]);

  const refreshRecentFiles = useCallback(async () => {
    setRecentFiles(await storage.recentFiles());
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    // Storage writes must stay outside state updaters: StrictMode invokes
    // updaters twice, which previously added then removed the same favorite.
    const removing = favorites.includes(id);
    const next = removing ? favorites.filter((entry) => entry !== id) : [id, ...favorites];
    setFavorites(next);
    void (removing ? storage.removeFavorite(id) : storage.addFavorite(id)).then((ids) => { if (ids) setFavorites(ids); });
  }, [favorites]);

  const navigate = useCallback((path: string) => {
    setDrawerOpen(false);
    setPaletteOpen(false);
    routeNavigate(path, locale);
  }, [locale]);

  const openTool = useCallback((id: string) => {
    setRecentTools((current) => [id, ...current.filter((entry) => entry !== id)].slice(0, 24));
    void storage.pushRecentTool(id);
    navigate(`/tools/${id}`);
  }, [navigate]);

  const openCategory = useCallback((id: CategoryId) => navigate(`/${id}`), [navigate]);

  useEffect(() => {
    const onToggle = () => toggleTheme();
    const onPasteEvent = () => window.dispatchEvent(new Event("lk:paste-now"));
    window.addEventListener("lk:toggle-theme", onToggle);
    window.addEventListener("lk:paste", onPasteEvent);
    return () => {
      window.removeEventListener("lk:toggle-theme", onToggle);
      window.removeEventListener("lk:paste", onPasteEvent);
    };
  }, [toggleTheme]);

  useEffect(() => installShortcuts({
    onSearch: () => setPaletteOpen((open) => !open),
    onFocusSearch: () => setPaletteOpen(true),
    onOpen: () => window.dispatchEvent(new Event("lk:open-file")),
    onPaste: () => window.dispatchEvent(new Event("lk:paste-now")),
    onShortcuts: () => setShortcutsOpen((open) => !open),
    onHome: () => navigate("/"),
    onEscape: () => { setPaletteOpen(false); setShortcutsOpen(false); setDrawerOpen(false); },
    onClose: () => { setPaletteOpen(false); setShortcutsOpen(false); setDrawerOpen(false); },
    onToggleTheme: toggleTheme,
    onRun: () => window.dispatchEvent(new Event("lk:run-tool")),
    onExport: () => document.querySelector<HTMLButtonElement>(".export-menu button")?.click(),
    onSave: () => window.dispatchEvent(new Event("lk:save")),
  }), [navigate, toggleTheme]);

  useEffect(() => {
    const onDragOver = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      setDragging(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setDragging(false);
    };
    const onDrop = async (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      const incoming = await collectDroppedFiles(event as unknown as import("react").DragEvent);
      if (!incoming.length) return;
      const first = incoming[0];
      const textLike = /\.(txt|md|csv|tsv|json|jsonl|ya?ml|js|jsx|ts|tsx|py|css|html|xml|log)$/i.test(first.name) || first.type.startsWith("text/");
      let content = "";
      if (textLike && incoming.length === 1) {
        try { content = await first.text(); } catch { content = ""; }
      }
      setHandoff({ files: incoming, text: content || undefined, source: "drop", at: Date.now() });
      void storage.addRecentFile(incoming.slice(0, 8), "home").then(() => { void refreshRecentFiles(); });
      if (location.route.kind !== "tool") navigate("/");
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [location.route.kind, navigate, refreshRecentFiles]);

  const t = useCallback((key: string) => translate(key, locale), [locale]);
  const context = useMemo(() => ({
    location, locale, prefs, effectiveTheme, favorites, recentTools, recentFiles,
    paletteOpen, shortcutsOpen, handoff, navigate, openTool, openCategory, setPrefs,
    toggleFavorite, setPaletteOpen, setShortcutsOpen, toggleTheme, setHandoff,
    refreshRecentFiles, t,
  }), [location, locale, prefs, effectiveTheme, favorites, recentTools, recentFiles,
    paletteOpen, shortcutsOpen, handoff, navigate, openTool, openCategory, setPrefs,
    toggleFavorite, toggleTheme, refreshRecentFiles, t]);

  // Do not accept input before the real IndexedDB-backed modules are loaded.
  // Otherwise a favorite saved in the in-memory fallback is lost on the next
  // reload when core state replaces the fallback state.
  if (!coreReady || !prefsReady) {
    return (
      <div className="app-boot" role="status">
        <span className="pulse-dot" />
        <span>Opening local tools…</span>
      </div>
    );
  }

  const content = renderRoute(location, { openTool, openCategory, navigate, locale, favorites, coreTick });

  return (
    <AppContext.Provider value={context}>
      <div className={`app-shell${prefs.sidebarCollapsed ? " is-rail-collapsed" : ""}`} dir={isRTL(locale) ? "rtl" : undefined}>
        <Rail />
        <main className="main-content" id="main">
          <TopBar onOpenDrawer={() => setDrawerOpen(true)} />
          <div className="content-wrap">{content}</div>
        </main>
        <MobileBar onOpenDrawer={() => setDrawerOpen(true)} />
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        {paletteOpen && <CommandPalette />}
        {shortcutsOpen && <ShortcutsDialog />}
        {dragging && (
          <div className="global-drop" aria-hidden="true">
            <div className="global-drop__inner card"><UploadCloud size={34} /><strong>Drop to work locally</strong><span>Files are read in this tab. Nothing is uploaded.</span></div>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}

function renderRoute(
  location: ParsedLocation,
  actions: {
    openTool: (id: string) => void;
    openCategory: (id: CategoryId) => void;
    navigate: (path: string) => void;
    locale: Locale;
    favorites: string[];
    coreTick: number;
  },
) {
  void actions.coreTick;
  const route = location.route;
  if (route.kind === "home") return <Home />;
  if (route.kind === "category") return <CategoryPage id={route.id} />;
  if (route.kind === "tool") {
    const spec = registry().findTool(route.id) ?? registry().TOOLS.find((tool) => tool.id === route.id);
    if (!spec) return (
      <section className="simple-hero">
        <p className="eyebrow micro">404 / local tool</p>
        <h1>Tool not found</h1>
        <p className="lede">This tool is not in the catalog. Browse a category to find another local tool.</p>
        <button className="btn btn--primary" onClick={() => actions.navigate("/")}>Back to home</button>
      </section>
    );
    return <ToolWorkspace key={spec.id} spec={spec} />;
  }
  if (route.kind === "page") {
    switch (route.id) {
      case "favorites": return <SavedPage kind="favorites" />;
      case "recent": return <SavedPage kind="recent" />;
      case "settings": return <SettingsPage />;
      case "privacy": return <PrivacyPage />;
      case "contact": return <ContactPage />;
      case "shortcuts": return <ShortcutsPage />;
    }
  }
  return <Home />;
}
