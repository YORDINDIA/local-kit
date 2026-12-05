// Path routing contract. Locale is derived from the URL prefix.

import { CATEGORY_IDS, type CategoryId } from "./types";

export const LOCALES = ["en", "zh", "ja", "es", "fr", "de", "hi", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

// Vite injects the deployment base ("/" locally, "/<repo>/" on Pages).
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

export function asset(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${BASE}${clean}`;
}

function stripBase(pathname: string): string {
  if (!BASE) return pathname;
  if (pathname === BASE) return "/";
  if (pathname.startsWith(`${BASE}/`)) return pathname.slice(BASE.length);
  return pathname;
}

export type Route =
  | { kind: "home" }
  | { kind: "category"; id: CategoryId }
  | { kind: "tool"; id: string }
  | { kind: "page"; id: "recent" | "favorites" | "settings" | "privacy" | "contact" | "shortcuts" }
  | { kind: "notfound" };

export interface ParsedLocation {
  locale: Locale;
  route: Route;
}

export function parsePath(pathname: string): ParsedLocation {
  const parts = stripBase(pathname).split("/").filter(Boolean);
  let locale: Locale = "en";
  if (parts.length && (LOCALES as readonly string[]).includes(parts[0])) {
    locale = parts.shift() as Locale;
  }
  if (parts.length === 0) return { locale, route: { kind: "home" } };
  if (parts[0] === "tools" && parts[1]) return { locale, route: { kind: "tool", id: parts[1] } };
  if ((CATEGORY_IDS as readonly string[]).includes(parts[0])) {
    return { locale, route: { kind: "category", id: parts[0] as CategoryId } };
  }
  if (["recent", "favorites", "settings", "privacy", "contact", "shortcuts"].includes(parts[0])) {
    return { locale, route: { kind: "page", id: parts[0] as Extract<Route, { kind: "page" }>["id"] } };
  }
  return { locale, route: { kind: "notfound" } };
}

export function prefix(locale: string): string {
  return locale && locale !== "en" ? `/${locale}` : "";
}

export function href(path: string, locale = "en"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const local = `${prefix(locale)}${clean === "/" ? "/" : clean.replace(/\/$/, "") + "/"}`.replace(/\/$/, "") || "/";
  return `${BASE}${local}` || "/";
}

export function navigate(path: string, locale = "en"): void {
  const target = href(path, locale);
  if (window.location.pathname !== target) window.history.pushState({ locale }, "", target);
  window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  window.dispatchEvent(new PopStateEvent("popstate"));
}
