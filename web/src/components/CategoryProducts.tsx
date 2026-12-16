/**
 * A category's products: sort, list, pages. Stands in for Task 9's <SearchResults> until it
 * exists; the category page renders exactly one of these, so the swap is one line.
 */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { catalog, SORT_BY, type CatalogSearch } from "../api";
import { pluralize } from "../lib/format";
import { EmptyState } from "./EmptyState";
import { ListingCard } from "./ListingCard";
import { Pager } from "./Pager";

export interface CategoryProductsProps {
  /** Category slug sent as `categorySlugs`. */
  slug: string;
  /** Category name for copy, e.g. "CRM". */
  name: string;
  pageSize?: number;
  className?: string;
}

type Status = "loading" | "ready" | "error";

export function CategoryProducts({ slug, name, pageSize = 10, className = "" }: CategoryProductsProps) {
  const selectId = useId();
  const topRef = useRef<HTMLDivElement>(null);
  const [sortBy, setSortBy] = useState(1);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CatalogSearch | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    catalog
      .search({ categorySlugs: [slug], sortBy, page, pageSize })
      .then(result => {
        if (cancelled) return;
        setData(result);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "The products did not load.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [slug, sortBy, page, pageSize, attempt]);

  const goTo = (next: number) => {
    setStatus("loading");
    setPage(next);
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const total = data?.totalCount ?? 0;

  return (
    <div className={`category-products ${className}`.trim()} ref={topRef} aria-busy={status === "loading"}>
      <div className="category-products__bar">
        <p className="category-products__count" aria-live="polite">
          {data ? pluralize(total, "product") : " "}
        </p>
        <div className="category-products__sort">
          <label htmlFor={selectId}>Sort by</label>
          <select
            id={selectId}
            className="input"
            value={sortBy}
            onChange={e => {
              setStatus("loading");
              setSortBy(Number(e.target.value));
              setPage(1);
            }}
          >
            {Object.entries(SORT_BY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {status === "error" && (
        <div className="category-products__error" role="alert">
          <p>
            The {name} products didn’t load ({error}). Check your connection, then try again.
          </p>
          <button
            className="btn btn--outline btn--sm"
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt(n => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}

      {status !== "error" && !data && (
        <div className="category-products__list" role="status">
          <span className="visually-hidden">Loading {name} products</span>
          {[0, 1, 2].map(i => (
            <div key={i} className="category-products__ghost" aria-hidden="true" />
          ))}
        </div>
      )}

      {data && status !== "error" && data.items.length === 0 && (
        <EmptyState
          compact
          title={`No ${name} products listed yet`}
          body="Vendors are adding products every week. Browse a neighbouring category in the meantime."
          action={
            <Link className="btn btn--outline btn--sm" to="/categories">
              All categories
            </Link>
          }
        />
      )}

      {data && status !== "error" && data.items.length > 0 && (
        <>
          <div className={`category-products__list${status === "loading" ? " is-stale" : ""}`}>
            {data.items.map(listing => (
              <ListingCard key={listing.id} listing={listing} variant="row" />
            ))}
          </div>
          <Pager className="category-products__pager" page={data.page} totalPages={data.totalPages} onPage={goTo} />
        </>
      )}
    </div>
  );
}
