import { useEffect } from "react";
import { asset, href } from "../../core/routes";
import { useApp } from "../lib/context";

/**
 * Shown for URLs that match no route. It renders inside the app shell,
 * so the page's main landmark comes from the shell, not from this view.
 */
export function NotFound() {
  const { t, locale } = useApp();
  const home = href("/", locale);
  const pageTitle = t("notFound.title");
  useEffect(() => {
    const previous = document.title;
    document.title = `${pageTitle} — local.kit`;
    return () => {
      document.title = previous;
    };
  }, [pageTitle]);
  return (
    <section className="not-found card" aria-labelledby="not-found-title">
      <img
        className="not-found__art"
        src={asset("/art/not-found.webp")}
        alt={t("notFound.artAlt")}
        width={1152}
        height={864}
        decoding="async"
      />
      <p className="micro eyebrow">404</p>
      <h1 id="not-found-title">{t("notFound.title")}</h1>
      <p className="lede">{t("notFound.detail")}</p>
      <div className="not-found__actions">
        <a className="btn btn--primary" href={home}>{t("notFound.home")}</a>
        <a className="btn btn--quiet" href={`${home}#browse`}>{t("notFound.browse")}</a>
      </div>
    </section>
  );
}
