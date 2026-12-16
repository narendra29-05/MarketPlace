import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { catalog, type CatalogHome } from "../api";
import { CategoryIcon } from "../components/CategoryIcon";
import { EmptyState } from "../components/EmptyState";
import { ListingCard } from "../components/ListingCard";
import { Section } from "../components/Section";
import { SoftwareMap } from "../components/SoftwareMap";
import { StatStrip } from "../components/StatStrip";
import { compactCount, pluralize } from "../lib/format";
import "../theme/pages/home.css";

/** Searches people in Indian SMBs actually type; each opens the search page. */
const POPULAR_SEARCHES = ["GST billing", "CRM", "Payroll", "Inventory", "Helpdesk"];

/** Worked example for the scoring note: category average 3.9, prior weight 5 (CategoryGridCalculator). */
const PRIOR = 3.9;
const PRIOR_WEIGHT = 5;
const blended = (rating: number, count: number) => (rating * count + PRIOR * PRIOR_WEIGHT) / (count + PRIOR_WEIGHT);

const DIMENSIONS = [
  {
    name: "Features",
    body: "Does it do the job your team needs, without spreadsheets and workarounds on the side?",
  },
  {
    name: "Value for money",
    body: "Is the rupee price fair for what you get, once per-user charges and add-ons are counted?",
  },
  {
    name: "Customer support",
    body: "Do you get real help when something breaks, in your working hours and your language?",
  },
];

type Status = "loading" | "ready" | "error";

function useHome() {
  const [data, setData] = useState<CatalogHome | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    catalog
      .home()
      .then(home => {
        if (cancelled) return;
        setData(home);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "The catalogue did not load.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setError(null);
    setAttempt(n => n + 1);
  }, []);

  return { data, status, error, retry };
}

function HeroSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };
  return (
    <form className="home-search" role="search" onSubmit={submit}>
      <label htmlFor="home-search-input" className="visually-hidden">
        Search software
      </label>
      <input
        id="home-search-input"
        className="home-search__input"
        type="search"
        placeholder="Search software"
        value={q}
        onChange={e => setQ(e.target.value)}
        autoComplete="off"
      />
      <button className="btn btn--primary btn--lg" type="submit">
        Search
      </button>
    </form>
  );
}

export default function HomePage() {
  const { data, status, error, retry } = useHome();
  // Hover or focus previews a business area on the map; a click pins it.
  const [preview, setPreview] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const spotlight = preview ?? pinned;

  const legend = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const p of data.mapPoints) counts.set(p.categoryGroup, (counts.get(p.categoryGroup) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], "en"));
  }, [data]);

  const stats = data?.stats;

  return (
    <div className="home">
      <section className="home-hero container" aria-labelledby="home-title">
        <div className="home-hero__copy">
          <h1 id="home-title" className="home-hero__title">
            Software for Indian businesses, lit up by the people who use it.
          </h1>
          <p className="home-hero__lede">
            Findly is a software marketplace. Compare tools side by side, read verified reviews from Indian
            teams, see prices in rupees and talk to vendors directly.
          </p>
          <HeroSearch />
          <p className="home-hero__popular">
            <span className="muted">Popular</span>
            {POPULAR_SEARCHES.map(term => (
              <Link key={term} to={`/search?q=${encodeURIComponent(term)}`} className="home-chip">
                {term}
              </Link>
            ))}
          </p>
        </div>

        <div className="home-hero__map">
          {status === "loading" && (
            <div className="home-map-state home-map-state--loading" role="status">
              <span className="visually-hidden">Loading the software map</span>
            </div>
          )}
          {status === "error" && (
            <div className="home-map-state home-map-state--error" role="alert">
              <span className="home-map-state__point" aria-hidden="true" />
              <p className="home-map-state__title">The map didn’t load</p>
              <p className="muted">Findly couldn’t reach the catalogue ({error}). Check your connection, then try again.</p>
              <button className="btn btn--outline btn--sm" type="button" onClick={retry}>
                Try again
              </button>
            </div>
          )}
          {status === "ready" && data && data.mapPoints.length === 0 && (
            <div className="home-map-state">
              <EmptyState
                compact
                title="No products listed yet"
                body="The first products to be approved will appear here as lights."
                action={
                  <Link className="btn btn--outline btn--sm" to="/vendor">
                    List your product
                  </Link>
                }
              />
            </div>
          )}
          {status === "ready" && data && data.mapPoints.length > 0 && (
            <SoftwareMap points={data.mapPoints} spotlight={spotlight} />
          )}
          {legend.length > 0 && (
            <div className="home-map-bar">
              <ul
                className="home-legend"
                aria-label="Spotlight a business area on the map"
                onPointerLeave={() => setPreview(null)}
              >
                {legend.map(([name, count]) => (
                  <li key={name}>
                    <button
                      type="button"
                      className={`home-legend__item${spotlight === name ? " is-on" : ""}`}
                      aria-pressed={pinned === name}
                      onPointerEnter={e => e.pointerType === "mouse" && setPreview(name)}
                      onFocus={e => e.currentTarget.matches(":focus-visible") && setPreview(name)}
                      onBlur={() => setPreview(null)}
                      onClick={() => {
                        setPreview(null);
                        setPinned(cur => (cur === name ? null : name));
                      }}
                    >
                      <span className="home-legend__light" aria-hidden="true" />
                      <span className="home-legend__name">{name}</span>
                      <span className="home-legend__count num">{count}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="home-map-key" aria-hidden="true">
                <span className="home-map-key__item">
                  <span className="home-map-key__light home-map-key__light--dim" />
                  <span className="home-map-key__light home-map-key__light--bright" />
                  Brighter is better rated
                </span>
                <span className="home-map-key__item">
                  <span className="home-map-key__light home-map-key__light--small" />
                  <span className="home-map-key__light home-map-key__light--large" />
                  Bigger has more reviews
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="container">
        {stats && (
          <StatStrip
            className="home-stats"
            items={[
              { value: compactCount(stats.products), label: "Products listed" },
              { value: compactCount(stats.reviews), label: "Verified reviews" },
              { value: compactCount(stats.categories), label: "Categories" },
              { value: compactCount(stats.vendors), label: "Vendors" },
            ]}
          />
        )}

        {data && data.categoryGroups.length > 0 && (
          <Section
            id="home-categories"
            title="Browse categories"
            lede="Every category, grouped by the part of the business it serves."
            action={<Link to="/categories">All categories</Link>}
          >
            <div className="home-groups">
              {data.categoryGroups.map(group => (
                <div className="home-group" key={group.name}>
                  <h3 className="home-group__name">
                    {group.name}
                    <span className="home-group__count num">
                      {pluralize(group.categories.length, "category", "categories")}
                    </span>
                  </h3>
                  <ul className="home-group__list">
                    {group.categories.map(c => (
                      <li key={c.id}>
                        <Link
                          to={`/c/${c.slug}`}
                          className={`home-group__link${c.productCount === 0 ? " is-dim" : ""}`}
                        >
                          <CategoryIcon icon={c.icon} size={16} />
                          <span className="home-group__link-name">{c.name}</span>
                          <span className="home-group__link-count num">{c.productCount}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}

        {data && (
          <Section
            id="home-top-rated"
            title="Top rated"
            lede="The highest average ratings among products with at least three reviews."
            action={<Link to="/search?sortBy=1">See all by rating</Link>}
          >
            {data.topRated.length > 0 ? (
              <div className="home-tiles">
                {data.topRated.slice(0, 8).map(listing => (
                  <ListingCard key={listing.id} listing={listing} variant="tile" />
                ))}
              </div>
            ) : (
              <EmptyState compact title="No ratings yet" body="Products appear here once they have three reviews." />
            )}
          </Section>
        )}

        {data && data.featured.length > 0 && (
          <Section
            id="home-featured"
            title="Featured"
            lede="Picked by the Findly team for how well they serve Indian businesses. Placement is never paid."
          >
            <div className="home-rows">
              {data.featured.slice(0, 6).map(listing => (
                <ListingCard key={listing.id} listing={listing} variant="row" />
              ))}
            </div>
          </Section>
        )}

        <Section
          id="home-scoring"
          title="How Findly scores"
          lede="Every review rates the product overall and on three things buyers ask about most."
        >
          <div className="home-scoring">
            <ul className="home-dimensions">
              {DIMENSIONS.map(d => (
                <li className="home-dimension" key={d.name}>
                  <span className="home-dimension__light" aria-hidden="true" />
                  <h3 className="home-dimension__name">{d.name}</h3>
                  <p className="home-dimension__body">{d.body}</p>
                </li>
              ))}
            </ul>
            <div className="home-bayes">
              <h3 className="home-bayes__title">A few glowing reviews don’t win the grid</h3>
              <p className="muted">
                Each category page plots its products on a grid. To place a product there, its rating is blended with
                the category average as if it had {PRIOR_WEIGHT} extra average reviews: the satisfaction score. Ratings
                with many reviews barely move; ratings with two or three move toward the middle until more people
                confirm them.
              </p>
              <table className="home-bayes__table">
                <caption className="visually-hidden">Worked example with a category average of {PRIOR}</caption>
                <thead>
                  <tr>
                    <th scope="col">Reviews</th>
                    <th scope="col">Average</th>
                    <th scope="col">Grid satisfaction score</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="num">2</td>
                    <td className="num">5.0</td>
                    <td className="num home-bayes__result">{blended(5, 2).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="num">50</td>
                    <td className="num">4.5</td>
                    <td className="num home-bayes__result is-high">{blended(4.5, 50).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="home-bayes__note muted">
                Example category average {PRIOR}. Top rated, above, lists the highest plain averages among products
                with at least three reviews. Reviews count only after a moderator has read and approved them.
              </p>
            </div>
          </div>
        </Section>

        <section className="home-cta" aria-labelledby="home-cta-title">
          <div className="home-cta__copy">
            <h2 id="home-cta-title">Sell software to Indian businesses?</h2>
            <p className="muted">
              List your product and it appears on this map, in its categories and beside its alternatives. Buyers
              who ask for a demo or a quote come straight to you.
            </p>
          </div>
          <Link className="btn btn--primary btn--lg" to="/vendor">
            List your product
          </Link>
        </section>
      </div>
    </div>
  );
}
