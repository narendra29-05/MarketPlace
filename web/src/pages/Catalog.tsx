import { useEffect, useState, type FormEvent } from "react";

import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, PRICING, priceLine, type Category, type ListingSummary, type Paged } from "../api";
import { useCompare } from "../compare";
import { LogoTile, Pager, ScorePanel, scoresOf, Stars } from "../ui";

const SORTS: Array<[string, string]> = [
  ["1", "Highest rated"],
  ["2", "Most reviewed"],
  ["3", "Newest"],
  ["4", "Name A–Z"],
];

const RIBBON = [
  "Scored by verified reviews",
  "No sponsorships, no pay-to-rank",
  "Compare products side by side",
  "Free for buyers, honest with vendors",
];

function Hero({
  categories,
  top,
  notice,
  onSearch,
  onCategory,
}: {
  categories: Category[];
  top: ListingSummary[];
  notice: string | null;
  onSearch: (term: string) => void;
  onCategory: (slug: string) => void;
}) {
  const [term, setTerm] = useState("");
  const ranked = top.filter(listing => listing.reviewCount > 0).slice(0, 4);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(term.trim());
  }

  return (
    <>
    <div className="hero-band">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-eyebrow">Software comparison platform</div>
          <h1>
            Choose software on <span className="grad">evidence</span>, not ads.
          </h1>
          <p className="hero-sub">
            Every product is scored by verified reviews across the three things buyers actually argue
            about — features, value for money, and support.
          </p>

          <form className="hero-search" onSubmit={submit}>
            <input
              placeholder="Try “CRM”, “help desk”, “analytics”…"
              value={term}
              onChange={event => setTerm(event.target.value)}
              aria-label="Search software"
            />
            <button className="btn btn-primary">Search</button>
          </form>

          {notice && <div className="hero-notice">{notice}</div>}

          {categories.length > 0 && (
            <div className="hero-cats">
              {categories.slice(0, 8).map(category => (
                <button key={category.id} className="chip-cat" onClick={() => onCategory(category.slug)}>
                  {category.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {ranked.length > 0 && (
          <aside className="hero-panel">
            <div className="hp-head">
              <span className="hp-kicker">Top rated right now</span>
              <span className="hp-live">Live</span>
            </div>
            {ranked.map((listing, index) => (
              <Link to={`/l/${listing.slug}`} className="hp-row" key={listing.id}>
                <span className="hp-rank">{index + 1}</span>
                <LogoTile name={listing.name} />
                <span className="hp-name">
                  {listing.name}
                  <span className="hp-cat">{listing.categories[0]?.name ?? "Uncategorized"}</span>
                </span>
                <span className="hp-score">
                  <b>{Number(listing.averageRating).toFixed(1)}</b>
                  <span className="hp-track">
                    <span
                      className="hp-fill"
                      style={{ width: `${(Number(listing.averageRating) / 5) * 100}%` }}
                    />
                  </span>
                  <span className="hp-proof">
                    {listing.reviewCount} review{listing.reviewCount === 1 ? "" : "s"}
                  </span>
                </span>
              </Link>
            ))}
            <a className="hp-more" href="#results">
              See all products →
            </a>
          </aside>
        )}
      </div>
    </div>
    <div className="ribbon" aria-hidden>
      <div className="ribbon-track">
        {RIBBON.map(text => (
          <span key={text}>{text}</span>
        ))}
      </div>
    </div>
    </>
  );
}

/* G2-style "most popular categories", Findly cut: pick a category, see its leaders. */
function CategoryShowcase({ categories, initialSlug }: { categories: Category[]; initialSlug?: string }) {
  const [selected, setSelected] = useState<Category | null>(null);
  const [items, setItems] = useState<ListingSummary[]>([]);
  const active =
    selected ?? categories.find(category => category.slug === initialSlug) ?? categories[0] ?? null;

  useEffect(() => {
    if (!active) return;
    api
      .get<Paged<ListingSummary>>(`/catalog/listings?categorySlug=${active.slug}&sortBy=1&pageSize=3`)
      .then(result => setItems(result.items))
      .catch(() => setItems([]));
  }, [active?.slug]);

  if (categories.length === 0) return null;

  return (
    <section className="section">
      <div className="section-head">
        <div className="section-eyebrow">Browse by category</div>
        <h2>Every category has a winner.</h2>
        <p>Pick a category and meet its highest-scored products — ranked by buyers, not budgets.</p>
      </div>
      <div className="showcase">
        <div className="cat-list">
          {categories.slice(0, 10).map(category => (
            <button
              key={category.id}
              className={`cat-item${active?.id === category.id ? " active" : ""}`}
              onClick={() => setSelected(category)}
            >
              {category.name}
            </button>
          ))}
        </div>
        <div className="showcase-cards">
          {items.map(listing => (
            <Link to={`/l/${listing.slug}`} className="mini-card" key={listing.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <LogoTile name={listing.name} />
                {listing.reviewCount > 0 && (
                  <span className="mini-badge">{Number(listing.averageRating).toFixed(1)}</span>
                )}
              </div>
              <div>
                <div className="mini-card-name">{listing.name}</div>
                <div className="mini-card-tag">{listing.tagline ?? listing.shortDescription}</div>
              </div>
              <div className="mini-card-meta">
                <Stars value={listing.averageRating} />
                <span className="count">
                  {listing.reviewCount > 0 ? `${listing.reviewCount} review${listing.reviewCount === 1 ? "" : "s"}` : "New"}
                </span>
              </div>
            </Link>
          ))}
          {items.length === 0 && (
            <div className="empty showcase-empty">
              No published products in {active?.name} yet — it's wide open for the first vendor.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* G2-style dual CTA, Findly voice. */
function CtaBand() {
  return (
    <section className="section cta-band">
      <div className="cta-panel">
        <div className="cta-kicker">Using software?</div>
        <h3>Say what actually worked.</h3>
        <p>
          Your review scores a product on features, value and support — and becomes the evidence
          the next buyer relies on. Two minutes, real impact.
        </p>
        <a href="#results" className="btn btn-primary">
          Pick a product to review
        </a>
      </div>
      <div className="cta-panel alt">
        <div className="cta-kicker">Selling software?</div>
        <h3>Meet buyers mid-decision.</h3>
        <p>
          Findly puts your product in front of teams at the exact moment they're comparing options —
          and sends their requests straight to your pipeline.
        </p>
        <Link to="/vendor" className="btn btn-primary">
          List your product
        </Link>
      </div>
    </section>
  );
}

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allListings, setAllListings] = useState<ListingSummary[]>([]);
  const [result, setResult] = useState<Paged<ListingSummary> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const compare = useCompare();

  const search = params.get("search") ?? "";
  const categorySlug = params.get("category") ?? "";
  const pricingType = params.get("pricing") ?? "";
  const minRating = params.get("minRating") ?? "";
  const freeTrial = params.get("trial") === "1";
  const sortBy = params.get("sort") ?? "1";
  const page = Number(params.get("page") ?? "1");

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  }

  useEffect(() => {
    api.get<Category[]>("/catalog/categories").then(setCategories).catch(() => {});
    api
      .get<Paged<ListingSummary>>("/catalog/listings?sortBy=1&pageSize=50")
      .then(top => setAllListings(top.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const query = new URLSearchParams({ page: String(page), pageSize: "10", sortBy });
    if (search) query.set("search", search);
    if (categorySlug) query.set("categorySlug", categorySlug);
    if (pricingType) query.set("pricingType", pricingType);
    if (minRating) query.set("minRating", minRating);
    if (freeTrial) query.set("hasFreeTrial", "true");

    setError(null);
    api
      .get<Paged<ListingSummary>>(`/catalog/listings?${query}`)
      .then(fetched => {
        setResult(fetched);

        if (search && fetched.totalCount === 0) {
          // Nothing matched — stay in the hero and say so instead of navigating.
          setNotice(`No products match “${search}” yet. Try another term or pick a category below.`);
          return;
        }
        setNotice(null);

        if (search && fetched.totalCount === 1) {
          // One exact match — take the buyer straight to that product.
          navigate(`/l/${fetched.items[0].slug}`);
          return;
        }

        // Multiple matches — land on the data, not the hero.
        if (search || categorySlug) {
          requestAnimationFrame(() =>
            document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }),
          );
        }
      })
      .catch(err => setError(err.message));
  }, [search, categorySlug, pricingType, minRating, freeTrial, sortBy, page]);

  const hasFilters = Boolean(search || categorySlug || pricingType || minRating || freeTrial);

  return (
    <>
      <Hero
        categories={categories}
        top={allListings}
        notice={notice}
        onSearch={term => {
          setNotice(null);
          setParam("search", term || null);
        }}
        onCategory={slug => {
          setNotice(null);
          setParam("category", slug);
        }}
      />

      <div className="catalog" id="results">
        <aside className="rail">
          <div className="rail-head">
            <h2>Filters</h2>
            {hasFilters && (
              <button className="rail-clear" onClick={() => setParams(new URLSearchParams())}>
                Clear all
              </button>
            )}
          </div>
          <div className="rail-inner">
            <div className="rail-sec">
              <h3>Category</h3>
              <select value={categorySlug} onChange={event => setParam("category", event.target.value || null)}>
                <option value="">All categories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="rail-sec">
              <h3>Pricing</h3>
              <div className="fchip-grid">
                <button className={`fchip${pricingType === "" ? " active" : ""}`} onClick={() => setParam("pricing", null)}>
                  Any
                </button>
                {Object.entries(PRICING).map(([value, label]) => (
                  <button
                    key={value}
                    className={`fchip${pricingType === value ? " active" : ""}`}
                    onClick={() => setParam("pricing", value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="rail-sec">
              <h3>Rating</h3>
              <div className="fchip-grid cols-3">
                {[
                  ["", "Any"],
                  ["4", "4.0+"],
                  ["3", "3.0+"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    className={`fchip${minRating === value ? " active" : ""}`}
                    onClick={() => setParam("minRating", value || null)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="switch-row">
              <span>Free trial only</span>
              <input type="checkbox" checked={freeTrial} onChange={event => setParam("trial", event.target.checked ? "1" : null)} />
              <span className="switch" aria-hidden />
            </label>
          </div>
          <div className="rail-foot">
            <b>{result ? result.totalCount : "—"}</b>{" "}
            {result?.totalCount === 1 ? "product matches" : "products match"}
          </div>
        </aside>

        <section>
          <div className="result-meta" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>
              {result ? `${result.totalCount} product${result.totalCount === 1 ? "" : "s"}` : "Loading…"}
              {search && <> for “{search}”</>}
            </span>
            <select value={sortBy} onChange={event => setParam("sort", event.target.value)} aria-label="Sort results">
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="form-error">{error}</div>}

          {result && result.items.length === 0 && (
            <div className="empty">
              No software matches these filters yet. Clear a filter or try a different search term.
            </div>
          )}

          <div className="rows">
            {result?.items.map(listing => (
              <article className="row-card" key={listing.id}>
                <LogoTile name={listing.name} />
                <div>
                  <Link className="row-name" to={`/l/${listing.slug}`}>
                    {listing.name}
                  </Link>
                  <div className="row-tag">{listing.tagline ?? listing.shortDescription}</div>
                  <div className="chips">
                    <span className="chip chip-price">{priceLine(listing)}</span>
                    {listing.hasFreeTrial && <span className="chip chip-trial">{listing.freeTrialDays}-day trial</span>}
                    {listing.categories.map(category => (
                      <span className="chip" key={category.id}>
                        {category.name}
                      </span>
                    ))}
                  </div>
                </div>
                <ScorePanel scores={scoresOf(listing)} />
                <div className="row-actions">
                  <Link className="btn btn-primary btn-sm" to={`/l/${listing.slug}`}>
                    View
                  </Link>
                  <label className="compare-check">
                    <input
                      type="checkbox"
                      checked={compare.has(listing.id)}
                      onChange={() => compare.toggle({ id: listing.id, name: listing.name })}
                    />
                    Compare
                  </label>
                </div>
              </article>
            ))}
          </div>

          {result && <Pager page={result.page} totalPages={result.totalPages} onPage={p => setParam("page", String(p))} />}
        </section>
      </div>

      <CategoryShowcase categories={categories} initialSlug={allListings[0]?.categories[0]?.slug} />
      <CtaBand />
    </>
  );
}
