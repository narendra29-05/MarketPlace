import { pageWindow } from "../lib/paging";

export interface PagerProps {
  /** 1-based current page. */
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
  className?: string;
}

/** Previous / numbered pages / next. Renders nothing for a single page. */
export function Pager({ page, totalPages, onPage, className = "" }: PagerProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className={`pager ${className}`.trim()} aria-label="Pages">
      <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <ol className="pager__pages">
        {pageWindow(page, totalPages).map((n, index) =>
          n === null ? (
            <li key={`gap-${index}`} className="pager__gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                className={`pager__page num${n === page ? " is-current" : ""}`}
                aria-current={n === page ? "page" : undefined}
                aria-label={`Page ${n}`}
                onClick={() => onPage(n)}
              >
                {n}
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
