import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CategoryIcon } from "../components/CategoryIcon";
import { EmptyState } from "../components/EmptyState";
import { compactCount, pluralize } from "../lib/format";
import { filterCategories, groupAnchor } from "../lib/grid";
import { useCategories } from "../lib/useCategories";
import "../theme/pages/categories.css";

/** A card shows one light per product, up to this many; the count says the rest. */
const MAX_LIGHTS = 12;

export default function CategoriesPage() {
  const { categories, groups, loading, error, retry } = useCategories();
  const [query, setQuery] = useState("");
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  const visibleGroups = useMemo(
    () =>
      groups
        .map(g => ({ ...g, categories: filterCategories(g.categories, query) }))
        .filter(g => g.categories.length > 0),
    [groups, query],
  );
  const matchCount = visibleGroups.reduce((n, g) => n + g.categories.length, 0);
  const filtering = query.trim().length > 0;
  const productTotal = groups.reduce((n, g) => n + g.productCount, 0);
  const categoryTotal = groups.reduce((n, g) => n + g.categories.length, 0);

  // Arriving from a category page's group link (/categories#group-...): scroll once it renders.
  useEffect(() => {
    if (!location.hash || groups.length === 0) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [location.hash, groups.length]);

  useEffect(() => {
    const previous = document.title;
    document.title = "All software categories — Findly";
    return () => {
      document.title = previous;
    };
  }, []);

  // "/" jumps to the filter, as on most catalogues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="container categories">
      <header className="categories-head">
        <div className="categories-head__titles">
          <h1 className="categories-head__title">Every kind of business software</h1>
          <p className="categories-head__lede">
            {categoryTotal > 0
              ? `${pluralize(categoryTotal, "category", "categories")} and ${compactCount(productTotal)} products, grouped by the part of the business they serve.`
              : "Categories grouped by the part of the business they serve."}
          </p>
        </div>
        <div className="categories-filter" role="search">
          <label htmlFor={inputId} className="categories-filter__label">
            Filter categories
          </label>
          <div className="categories-filter__box">
            <input
              ref={inputRef}
              id={inputId}
              className="categories-filter__input"
              type="search"
              placeholder="Payroll, invoices, helpdesk…"
              value={query}
              autoComplete="off"
              aria-describedby={`${inputId}-count`}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
            />
            <kbd className="categories-filter__kbd" aria-hidden="true">
              /
            </kbd>
          </div>
          <p id={`${inputId}-count`} className="categories-filter__count" aria-live="polite">
            {filtering && !loading ? (matchCount === 0 ? "No categories match" : `${pluralize(matchCount, "category", "categories")} match`) : ""}
          </p>
        </div>
      </header>

      {visibleGroups.length > 0 && (
        <nav className="categories-jump" aria-label="Jump to a group">
          <ul>
            {visibleGroups.map(g => (
              <li key={g.name}>
                <a href={`#${groupAnchor(g.name)}`} className="categories-jump__link">
                  {g.name}
                  <span className="categories-jump__count num">{g.categories.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {loading && categories.length === 0 && (
        <div className="categories-loading" role="status">
          <span className="visually-hidden">Loading categories</span>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className="categories-loading__card" aria-hidden="true" />
          ))}
        </div>
      )}

      {error && categories.length === 0 && (
        <div className="categories-error" role="alert">
          <span className="categories-error__point" aria-hidden="true" />
          <h2 className="categories-error__title">The categories didn’t load</h2>
          <p className="muted">Findly couldn’t reach the catalogue ({error}). Check your connection, then try again.</p>
          <button className="btn btn--outline btn--sm" type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {filtering && !loading && matchCount === 0 && categories.length > 0 && (
        <EmptyState
          title="No categories match"
          body={
            <>
              Nothing is called or described as “{query.trim()}”. Try a shorter word, or search products instead.
            </>
          }
          action={
            <>
              <button className="btn btn--outline" type="button" onClick={() => setQuery("")}>
                Clear the filter
              </button>
              <Link className="btn btn--primary" to={`/search?q=${encodeURIComponent(query.trim())}`}>
                Search products
              </Link>
            </>
          }
        />
      )}

      {visibleGroups.map(g => (
        <section key={g.name} className="categories-group" id={groupAnchor(g.name)} aria-labelledby={`${groupAnchor(g.name)}-title`}>
          <header className="categories-group__head">
            <h2 className="categories-group__title" id={`${groupAnchor(g.name)}-title`}>
              {g.name}
            </h2>
            <p className="categories-group__meta num">
              {pluralize(g.categories.reduce((n, c) => n + c.productCount, 0), "product")}
            </p>
          </header>
          <ul className="categories-group__grid">
            {g.categories.map(c => (
              <li key={c.id}>
                <Link to={`/c/${c.slug}`} className={`category-card${c.productCount === 0 ? " is-empty" : ""}`}>
                  <span className="category-card__icon" aria-hidden="true">
                    <CategoryIcon icon={c.icon} size={20} />
                  </span>
                  <span className="category-card__name">{c.name}</span>
                  {c.description && <span className="category-card__desc">{c.description}</span>}
                  <span className="category-card__foot">
                    <span className="category-card__lights" aria-hidden="true">
                      {Array.from({ length: Math.min(c.productCount, MAX_LIGHTS) }, (_, i) => (
                        <span key={i} className="category-card__light" />
                      ))}
                    </span>
                    <span className="category-card__count num">
                      {c.productCount === 0 ? "No products yet" : pluralize(c.productCount, "product")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
