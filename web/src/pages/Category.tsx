import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, catalog, QUADRANT, type CategoryPage as CategoryPageData, type GridPoint, type Quadrant } from "../api";
import { useCompare } from "../compare";
import { CategoryIcon } from "../components/CategoryIcon";
import { CategoryProducts } from "../components/CategoryProducts";
import { ConstellationGrid } from "../components/ConstellationGrid";
import { EmptyState } from "../components/EmptyState";
import { GlowScore } from "../components/GlowScore";
import { ListingCard } from "../components/ListingCard";
import { Section } from "../components/Section";
import { compactCount, pluralize } from "../lib/format";
import { groupAnchor } from "../lib/grid";
import "../theme/pages/category.css";

type Status = "loading" | "ready" | "error" | "not-found";

/** What each quadrant means, in a buyer's words. */
const QUADRANT_NOTE: Record<Quadrant, string> = {
  leader: "Highly rated and widely reviewed",
  "high-performer": "Highly rated, fewer reviews so far",
  contender: "Widely reviewed, rated below the middle",
  niche: "Fewer reviews, rated below the middle",
};

const KEY_ORDER: Quadrant[] = ["leader", "high-performer", "contender", "niche"];

const MAX_COMPARE_LEADERS = 3;

function useCategoryPage(slug: string) {
  const [data, setData] = useState<CategoryPageData | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadedSlug, setLoadedSlug] = useState(slug);

  // A new slug starts from a clean loading state (render-time reset, not an effect).
  if (loadedSlug !== slug) {
    setLoadedSlug(slug);
    setData(null);
    setStatus("loading");
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    catalog
      .category(slug)
      .then(page => {
        if (cancelled) return;
        setData(page);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setStatus("not-found");
          return;
        }
        setError(err instanceof Error ? err.message : "The category did not load.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setError(null);
    setAttempt(n => n + 1);
  }, []);

  return { data, status, error, retry };
}

function CompareLeaders({ leaders }: { leaders: CategoryPageData["leaders"] }) {
  const { has, toggle, items } = useCompare();
  const [note, setNote] = useState("");
  const picks = leaders.slice(0, MAX_COMPARE_LEADERS);
  const toAdd = picks.filter(l => !has(l.id));
  const room = Math.max(0, 4 - items.length);
  const allIn = picks.length > 0 && toAdd.length === 0;

  const add = () => {
    const adding = toAdd.slice(0, room);
    adding.forEach(l => toggle({ id: l.id, name: l.name }));
    setNote(
      adding.length === 0
        ? "The compare tray is full. Remove a product to add the leaders."
        : `Added ${adding.map(l => l.name).join(", ")} to compare.`,
    );
  };

  if (picks.length === 0) return null;
  return (
    <div className="category-head__compare">
      <button className="btn btn--outline" type="button" onClick={add} disabled={allIn}>
        <span className={`category-head__compare-light${allIn ? " is-on" : ""}`} aria-hidden="true" />
        {allIn ? "Leaders in compare" : picks.length === 1 ? "Compare the leader" : "Compare leaders"}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {note}
      </span>
    </div>
  );
}

function GridKey({
  points,
  activeId,
  onActive,
}: {
  points: GridPoint[];
  activeId: number | null;
  onActive: (id: number | null) => void;
}) {
  return (
    <ul className="grid-key" aria-label="Products by quadrant">
      {KEY_ORDER.map(q => {
        const members = points.filter(p => p.quadrant === q).sort((a, b) => b.satisfaction - a.satisfaction);
        return (
          <li key={q} className={`grid-key__quadrant grid-key__quadrant--${q}`}>
            <h3 className="grid-key__title">
              <span className="grid-key__light" aria-hidden="true" />
              {QUADRANT[q]}
            </h3>
            <p className="grid-key__note">{QUADRANT_NOTE[q]}</p>
            {members.length > 0 ? (
              <ul className="grid-key__list">
                {members.map(p => (
                  <li key={p.id}>
                    <Link
                      to={`/p/${p.slug}`}
                      className={`grid-key__product${activeId === p.id ? " is-active" : ""}`}
                      onPointerEnter={e => e.pointerType === "mouse" && onActive(p.id)}
                      onPointerLeave={e => e.pointerType === "mouse" && onActive(null)}
                      onFocus={() => onActive(p.id)}
                      onBlur={() => onActive(null)}
                    >
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="grid-key__none">None yet</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CategorySkeleton() {
  return (
    <div className="container category" role="status">
      <span className="visually-hidden">Loading the category</span>
      <div className="category-skeleton category-skeleton--head" aria-hidden="true" />
      <div className="category-skeleton category-skeleton--grid" aria-hidden="true" />
    </div>
  );
}

export default function CategoryPage() {
  const { slug = "" } = useParams();
  const { data, status, error, retry } = useCategoryPage(slug);
  const [activeId, setActiveId] = useState<number | null>(null);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `${data.category.name} software — Findly`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (status === "not-found") {
    return (
      <div className="container category-missing">
        <EmptyState
          title="There’s no category at this address"
          body={
            <>
              Findly has no category called <span className="category-missing__slug">{slug}</span>. It may have
              been renamed, or the link is mistyped.
            </>
          }
          action={
            <>
              <Link to="/categories" className="btn btn--primary">
                Browse all categories
              </Link>
              <Link to="/" className="btn btn--outline">
                Go to the home page
              </Link>
            </>
          }
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="container category-failed" role="alert">
        <span className="category-failed__point" aria-hidden="true" />
        <h1 className="category-failed__title">This category didn’t load</h1>
        <p className="muted">Findly couldn’t reach the catalogue ({error}). Check your connection, then try again.</p>
        <button className="btn btn--outline" type="button" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (!data) return <CategorySkeleton />;

  const { category, stats, grid, leaders } = data;
  const group = category.groupName;

  return (
    <div className="container category">
      <header className="category-head">
        <nav className="category-head__crumbs" aria-label="Breadcrumb">
          <Link to="/categories">Categories</Link>
          {group && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/categories#${groupAnchor(group)}`}>{group}</Link>
            </>
          )}
        </nav>
        <div className="category-head__main">
          <span className="category-head__icon" aria-hidden="true">
            <CategoryIcon icon={category.icon} size={26} />
          </span>
          <div className="category-head__titles">
            <h1 className="category-head__title">{category.name}</h1>
            {category.description && <p className="category-head__lede">{category.description}</p>}
          </div>
        </div>
        <div className="category-head__side">
          <dl className="category-head__stats">
            <div>
              <dt>Products</dt>
              <dd className="num">{compactCount(stats.products)}</dd>
            </div>
            <div>
              <dt>Reviews</dt>
              <dd className="num">{compactCount(stats.reviews)}</dd>
            </div>
            <div className="category-head__rating">
              <dt>Average rating</dt>
              <dd>
                <GlowScore value={stats.averageRating} count={stats.reviews} size="sm" />
              </dd>
            </div>
          </dl>
          <CompareLeaders leaders={leaders} />
        </div>
      </header>

      <Section
        id="category-grid"
        className="category-grid"
        title={`The ${category.name} grid`}
        lede={
          grid.length > 0
            ? `${pluralize(grid.length, "reviewed product")}, placed by how satisfied their users are and how many have reviewed them.`
            : "Products are placed here once people review them."
        }
      >
        <div className={`category-grid__body${grid.length === 0 ? " is-solo" : ""}`}>
          <ConstellationGrid
            points={grid}
            categoryName={category.name}
            activeId={activeId}
            onActiveChange={setActiveId}
          />
          {grid.length > 0 && <GridKey points={grid} activeId={activeId} onActive={setActiveId} />}
        </div>
        {grid.length > 0 && (
          <p className="category-grid__note muted">
            Satisfaction blends each product’s average rating with the category average, so two or three glowing
            reviews can’t top the grid. Market presence grows with the number of reviews. The lines cross at the
            category’s middle values.
          </p>
        )}
      </Section>

      {leaders.length > 0 && (
        <Section
          id="category-leaders"
          title={`Leaders in ${category.name}`}
          lede="Rated above the category middle by more reviewers than most."
        >
          <div className="category-leaders">
            {leaders.map(listing => (
              <ListingCard key={listing.id} listing={listing} variant="tile" />
            ))}
          </div>
        </Section>
      )}

      <Section id="category-products" title={`All ${category.name} software`}>
        <CategoryProducts key={category.slug} slug={category.slug} name={category.name} />
      </Section>
    </div>
  );
}
