# Stage 1 — Catalog & Discovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Findly into a full-looking software marketplace — rich seeded catalog, every discovery screen, and the "City Lights" visual identity.

**Architecture:** Schema + seed via new DbUp scripts. Read-heavy catalog data (media, plans, features, facets, map, grid) comes from one new Dapper read repository returning read records, so the write-side domain entities stay untouched. The React app is rebuilt screen by screen on a token-based dark/amber theme.

**Tech Stack:** .NET 10, Dapper, SQL Server 2022, DbUp, xUnit + NSubstitute; React 19, react-router 7, Vite 8, Vitest (new, for pure UI helpers).

**Spec:** `docs/superpowers/specs/2026-12-16-stage1-catalog-discovery-design.md`

## Global Constraints

- No blue / indigo / purple anywhere in the UI. Tokens: ground `#0B0806`, surfaces `#15100B` / `#1D1710`, hairline `rgba(255,196,112,.09)`, amber `#FFB547`, gold `#FFD58A`, ember `#FF7A3D`, sage `#A8D08D`, text `#F5ECDD`, muted `#A3937D`.
- Fonts: Fraunces (display), Inter (UI), JetBrains Mono (numbers/prices/scores), loaded from Google Fonts in `web/index.html`.
- All prices INR, formatted `₹1,499` with `en-IN` grouping (`₹1,00,000`).
- Seed products are fictional brands; no real-world company names.
- Every new SQL script exists twice: `db/Findly.Migrations/Scripts/fin/Tables/NNN_*.sql` (embedded, run) and a byte-identical mirror in `db/Findly.Db/fin/Tables/`.
- Scripts are idempotent (`IF NOT EXISTS` guards) like 001–011.
- ORDER BY / filter SQL is built only from fixed switches, never from user strings.
- Animations respect `prefers-reduced-motion`.
- Old route `/l/:slug` redirects to `/p/:slug`.

## Review Focus

1. Category with 0 or 1 published products → grid endpoint returns 200 with 0/1 points, no divide-by-zero; UI shows an empty-state, not a blank plane.
2. Listing with no plans / media / features / reviews → product page tabs render "Not provided yet" instead of crashing; rating distribution is all zeros.
3. Search with filters that match nothing → empty state with "Clear filters"; facet counts still returned.
4. Unknown slugs (`/c/nope`, `/p/nope`) → 404 from API, friendly not-found screen in UI.
5. Price filter with `minPrice > maxPrice` → 422 validation error, not an empty page.

---

### Task 1: Schema for rich catalog data

**Files:**
- Create: `Svc-Findly/db/Findly.Migrations/Scripts/fin/Tables/012_CatalogEnrichment.sql` (+ mirror in `db/Findly.Db/fin/Tables/`)
- Test: `Svc-Findly/tests/Findly.IntegrationTests/SchemaTests.cs`

**Produces:** tables/columns below, used by Tasks 2–3.

- `Categories` add: `GroupName NVARCHAR(100) NULL`, `Icon NVARCHAR(50) NULL`, `SortOrder INT NOT NULL DEFAULT 0`.
- `Listings` add: `Deployment INT NOT NULL DEFAULT 1` (flags 1 Cloud, 2 OnPremise, 4 Mobile), `CompanySizes INT NOT NULL DEFAULT 7` (flags 1 Small ≤50, 2 Mid 51–1000, 4 Enterprise >1000), `Languages NVARCHAR(300) NULL`, `SupportOptions NVARCHAR(300) NULL`, `IsFeatured BIT NOT NULL DEFAULT 0`, `HeadquartersCountry NVARCHAR(100) NULL`.
- New: `ListingMedia(Id, ListingId FK, Kind INT 1 screenshot|2 video, Url, Caption NULL, SortOrder)`, `ListingFeatures(Id, ListingId FK, GroupName, Name, Included BIT)`, `PricingPlans(Id, ListingId FK, Name, PriceInr DECIMAL(18,2) NULL, BillingPeriod INT 1 month|2 year|3 one-time, PerUser BIT, Highlights NVARCHAR(1000) NULL /* newline-separated */, IsPopular BIT, SortOrder)`, `ListingIntegrations(Id, ListingId FK, Name)`. Each child table: index on `ListingId`, FK `ON DELETE CASCADE`.

- [ ] **Step 1:** Write `SchemaTests.Enrichment_tables_exist` — via the API fixture's connection string, query `sys.tables` in schema `fin` and assert `ListingMedia`, `ListingFeatures`, `PricingPlans`, `ListingIntegrations` exist and `COL_LENGTH('fin.Listings','Deployment')` is not null.
- [ ] **Step 2:** `docker compose up -d` in `Svc-Findly`, wait healthy; run `dotnet test tests/Findly.IntegrationTests --filter SchemaTests` → FAIL.
- [ ] **Step 3:** Write script 012 + mirror; run `cd db/Findly.Migrations && dotnet run`.
- [ ] **Step 4:** Re-run the test → PASS. Run full unit suite → 67 pass.
- [ ] **Step 5:** Commit `feat(db): catalog enrichment schema`.

### Task 2: Seed generator, seed data and art

**Files:**
- Create: `Svc-Findly/scripts/seed/catalog-data.mjs` (vendors, categories, products as data), `Svc-Findly/scripts/seed/generate.mjs` (writes SQL + SVGs), output `013_SeedCatalog.sql` (+ mirror), output `web/public/media/logos/<slug>.svg`, `web/public/media/shots/<slug>-<n>.svg`.

**Produces:** `npm`-free node script: `node scripts/seed/generate.mjs` regenerates everything deterministically (seeded PRNG, seed `20261216`).

Data decisions:
- ~24 categories in 6 groups — Sales & Marketing (CRM, Marketing Automation, Email Marketing, Social Media), Finance (Accounting, Billing & Invoicing, Payroll, Expense Management), People (HR, Recruiting, Attendance), Operations (Project Management, Inventory, ERP, Field Service), Customer (Help Desk, Live Chat, Survey), IT & Security (Antivirus, Backup, Password Manager, Remote Desktop, Video Conferencing). Existing 12 slugs are kept (UPDATE their GroupName/Icon/SortOrder), new ones inserted.
- 15 fictional vendors (Verified), 60 fictional products (2–4 per category, some multi-category), 6 featured. Each: tagline, short + long description, INR plans (2–4), 8–16 features in 2–4 groups, 3 screenshots, 3–8 integrations (named after other seeded products or generic: "Google Workspace", "WhatsApp Business", "Tally" are generic tools — allowed as integration names only), deployment/company-size flags, languages "English, Hindi" etc., HQ country mostly India.
- ~500 Approved reviews: per product 0–20 (one product per category gets 0–2 to exercise sparse paths), Indian reviewer names, ratings drawn around a per-product quality mean; dated across 2025–2026; unique reviewer email per listing.
- Script ends by recomputing `AverageRating`, dimension ratings and `ReviewCount` on `Listings` from approved reviews.
- Logos: SVG monogram tile in amber-family hues; screenshots: SVG "dark app UI" mock (sidebar, chart bars, table rows) tinted per product.
- Script guarded: whole seed skipped if `fin.Listings` already has a row with `CreatedBy = 'seed'`.

- [ ] **Step 1:** Write data + generator; run `node scripts/seed/generate.mjs`; confirm SQL + 60 logos + 180 shots written.
- [ ] **Step 2:** Run migrations; verify with sqlcmd in container: `SELECT COUNT(*) FROM fin.Listings WHERE Status=2` → ≥60; reviews approved ≥450; categories ≥24.
- [ ] **Step 3:** Integration test `CatalogTests.Seeded_catalog_is_rich` — GET `catalog/listings?pageSize=50` totalCount ≥ 60.
- [ ] **Step 4:** Commit `feat(seed): fictional catalog, reviews and art`.

### Task 3: Catalog read repository

**Files:**
- Create: `Svc-Findly/src/Findly.Domain/Repositories/ICatalogReadRepository.cs`, `Svc-Findly/src/Findly.Domain/Repositories/CatalogReadModels.cs`, `Svc-Findly/src/Findly.Infrastructure/Persistence/Repositories/CatalogReadRepository.cs`
- Modify: `ListingSearchCriteria.cs`, `ListingRepository.SearchAsync`
- Test: `Svc-Findly/tests/Findly.IntegrationTests/CatalogReadRepositoryTests.cs` (resolve from the API factory's service provider)

**Produces (records in `CatalogReadModels.cs`):**
```csharp
public sealed record HomeStats(int Products, int Reviews, int Categories, int Vendors);
public sealed record MapPoint(int Id, string Slug, string Name, string CategoryGroup, decimal Rating, int ReviewCount);
public sealed record CategoryWithCount(int Id, string Name, string Slug, string? Description, string? GroupName, string? Icon, int SortOrder, int ProductCount);
public sealed record ListingAttributes(int Deployment, int CompanySizes, string? Languages, string? SupportOptions, bool IsFeatured, string? HeadquartersCountry);
public sealed record MediaItem(int Kind, string Url, string? Caption);
public sealed record FeatureItem(string GroupName, string Name, bool Included);
public sealed record PlanItem(int Id, string Name, decimal? PriceInr, int BillingPeriod, bool PerUser, IReadOnlyList<string> Highlights, bool IsPopular);
public sealed record ListingExtras(ListingAttributes Attributes, IReadOnlyList<MediaItem> Media, IReadOnlyList<FeatureItem> Features,
    IReadOnlyList<PlanItem> Plans, IReadOnlyList<string> Integrations, IReadOnlyList<int> RatingDistribution /* index 0 = 1★ … 4 = 5★ */);
public sealed record FacetCount(string Key, string Label, int Count);
public sealed record SearchFacets(IReadOnlyList<FacetCount> Categories, IReadOnlyList<FacetCount> Pricing, IReadOnlyList<FacetCount> Deployment, IReadOnlyList<FacetCount> CompanySize);
```
```csharp
public interface ICatalogReadRepository {
  Task<HomeStats> GetHomeStatsAsync(CancellationToken ct);
  Task<IReadOnlyList<MapPoint>> GetMapPointsAsync(int? categoryId, CancellationToken ct); // published only
  Task<IReadOnlyList<CategoryWithCount>> GetCategoriesWithCountsAsync(CancellationToken ct); // active, ordered GroupName, SortOrder
  Task<CategoryWithCount?> GetCategoryBySlugAsync(string slug, CancellationToken ct);
  Task<IReadOnlyList<int>> GetFeaturedListingIdsAsync(int take, CancellationToken ct);
  Task<ListingExtras> GetExtrasAsync(int listingId, CancellationToken ct);
  Task<IReadOnlyDictionary<int, ListingExtras>> GetExtrasAsync(IReadOnlyCollection<int> listingIds, CancellationToken ct);
  Task<IReadOnlyList<int>> GetAlternativeIdsAsync(int listingId, int take, CancellationToken ct); // shares a category, published, by rating desc
  Task<SearchFacets> GetFacetsAsync(ListingSearchCriteria criteria, CancellationToken ct); // counts within current search ignoring the facet's own filter
}
```
- `ListingSearchCriteria` gains `IReadOnlyList<string>? CategorySlugs, decimal? MinPrice, decimal? MaxPrice, int? Deployment, int? CompanySize, bool? FeaturedOnly`. Price filter uses the lowest non-null `PricingPlans.PriceInr` (monthly-equivalent: year ÷ 12). Deployment/CompanySize match with bitwise `& @X <> 0`. `CategorySlugs` is OR across slugs. Existing `CategorySlug` stays.

- [ ] **Step 1:** Tests against seeded DB: `Extras_for_seeded_listing_has_plans_media_features` (pick any seeded slug via search; plans ≥2, media ≥1, distribution sums to ReviewCount); `Alternatives_share_a_category_and_exclude_self`; `Facets_count_categories_for_empty_search` (sum of category facet counts ≥ 60); `Search_filters_by_deployment_flag`; `Map_points_only_published`.
- [ ] **Step 2:** Run → FAIL (types missing).
- [ ] **Step 3:** Implement; extend `ListingRepository.SearchAsync` where-builder for the new criteria.
- [ ] **Step 4:** Run → PASS; existing integration tests still pass.
- [ ] **Step 5:** Commit `feat(api): catalog read repository and richer search`.

### Task 4: Category grid calculator

**Files:**
- Create: `Svc-Findly/src/Findly.Application/Services/CategoryGridCalculator.cs`
- Test: `Svc-Findly/tests/Findly.UnitTests/Services/CategoryGridCalculatorTests.cs`

**Produces:** `public static IReadOnlyList<GridPoint> CategoryGridCalculator.Compute(IReadOnlyList<MapPoint> points)` and `public sealed record GridPoint(int Id, string Slug, string Name, decimal Satisfaction /*0–1*/, decimal Presence /*0–1*/, string Quadrant /* "leader"|"high-performer"|"contender"|"niche" */)`.

Algorithm (fixed by spec):
```
C = mean rating of points with reviews (3.5 if none); m = 5
bayes_i = (r_i*n_i + C*m) / (n_i + m)
satisfaction_i = (bayes_i - 1) / 4
raw_presence_i = ln(n_i + 1); presence_i = raw / max(raw) (0 if max = 0)
split at medians of satisfaction and presence:
  sat ≥ med & pres ≥ med → leader; sat ≥ med & pres < med → high-performer
  sat < med & pres ≥ med → contender; else niche
```

- [ ] **Step 1:** Tests: `Empty_input_returns_empty`; `Single_point_is_leader_with_presence_1_or_0` (n=0 → presence 0, quadrant "leader" since ≥ own median); `High_rating_many_reviews_is_leader`; `High_rating_few_reviews_is_high_performer`; `Low_rating_many_reviews_is_contender`; `Bayesian_pulls_single_5_star_below_many_4_8_star` (satisfaction(5★,1 review) < satisfaction(4.8★,40 reviews)).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: category grid quadrant calculator`.

### Task 5: Catalog API endpoints

**Files:**
- Modify: `ICatalogService.cs`, `CatalogService.cs`, `CatalogController.cs`, `CatalogSearchRequest.cs`, `CatalogSearchRequestValidator.cs`, `ListingDetailResponse.cs`, `CompareResponse.cs`
- Create: `Svc-Findly/src/Findly.Contracts/Responses/CatalogHomeResponse.cs`, `CategoryPageResponse.cs`, `CatalogSearchResponse.cs` (+ contract mirrors of the read records as response classes in `CatalogExtrasResponses.cs`)
- Test: `tests/Findly.UnitTests/Services/CatalogServiceTests.cs`, `tests/Findly.IntegrationTests/CatalogTests.cs`, `tests/Findly.UnitTests/Validators/CatalogSearchRequestValidatorTests.cs`

**Produces (JSON camelCase):**
- `GET /api/v1/catalog/home` → `{ stats: HomeStats, featured: ListingSummary[] (≤6), topRated: ListingSummary[] (≤8, reviewCount ≥ 3), categoryGroups: { name, categories: CategoryWithCount[] }[], mapPoints: MapPoint[] }`
- `GET /api/v1/catalog/categories` → unchanged shape **plus** `groupName, icon, productCount` on each item.
- `GET /api/v1/catalog/categories/{slug}` → `{ category: CategoryWithCount, stats: { products, reviews, averageRating }, grid: GridPoint[], leaders: ListingSummary[] (quadrant leader, by satisfaction, ≤5) }`; 404 unknown slug.
- `GET /api/v1/catalog/listings` → existing paged shape **plus** `facets: SearchFacets`. New query params: `categorySlugs` (repeatable), `minPrice`, `maxPrice`, `deployment`, `companySize`, `featured`.
- `GET /api/v1/catalog/listings/{slug}` → existing fields **plus** `attributes, media, features, plans, integrations, ratingDistribution`.
- `GET /api/v1/catalog/listings/{slug}/alternatives?take=6` → `ListingSummary[]`.
- `GET /api/v1/catalog/compare?ids=` → items **plus** `plans, features, attributes`.
- `ListingSummary` gains `startingPriceInr` (lowest monthly-equivalent plan price, null if none) and `isFeatured`.
- Validator: `minPrice`, `maxPrice` ≥ 0; `minPrice ≤ maxPrice` when both set (message "Minimum price cannot exceed maximum price."); `pageSize` 1–50.

- [ ] **Step 1:** Unit tests with NSubstitute: `Category_page_unknown_slug_throws_KeyNotFound`; `Category_page_leaders_are_only_leader_quadrant`; `Home_top_rated_excludes_listings_under_3_reviews`; validator test `Min_price_above_max_fails`.
- [ ] **Step 2:** Integration tests: `Home_returns_stats_map_and_groups`, `Category_page_returns_grid` (slug `crm`), `Category_page_unknown_is_404`, `Listing_detail_includes_plans_and_distribution`, `Alternatives_exclude_self`, `Search_returns_facets`, `Search_no_match_returns_empty_items_with_facets`, `Price_range_inverted_is_422`.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement (inject `ICatalogReadRepository` into `CatalogService`). **Step 5:** Run unit + integration → PASS.
- [ ] **Step 6:** Commit `feat(api): home, category page, facets, alternatives, rich detail`.

### Task 6: Web foundation — theme, shell, shared components

**Files:**
- Delete/replace: `web/src/styles.css`, `web/src/ui.tsx`
- Create: `web/src/theme/tokens.css`, `web/src/theme/base.css`, `web/src/theme/components.css`, `web/src/lib/format.ts`, `web/src/lib/format.test.ts`, `web/src/components/{GlowScore,LogoTile,ListingCard,Pager,EmptyState,Tabs,StatStrip,Section}.tsx`, `web/src/components/layout/{NavBar,Footer,CompareTray}.tsx`
- Modify: `web/index.html` (fonts, title "Findly — find software on evidence"), `web/src/App.tsx` (routes), `web/src/api.ts` (new types mirroring Task 5), `web/package.json` (vitest devDep, `"test": "vitest run"`)

**Produces:**
- `formatInr(value: number): string` → `₹1,499`, `₹1,00,000`; `planPriceLabel(plan: Plan): string` → `₹499 /user/mo`, `₹4,999 /yr`, `Free` (price 0), `Contact vendor` (null); `pluralize(n, word)`.
- `<GlowScore value={4.3} size="sm|md|lg" count?={123} />` — mono number + radial glow whose opacity = value/5; accessible label "Rated 4.3 out of 5".
- `<ListingCard listing variant="row|tile" />` with compare toggle (existing `compare.tsx` store kept).
- Routes: `/`, `/categories`, `/c/:slug`, `/search`, `/p/:slug`, `/compare`, `/vendor`, `/admin`, `/l/:slug` → redirect `/p/:slug`, `*` not-found.
- NavBar: brand, search (→ `/search?q=`), Categories mega-menu (groups from `/catalog/categories`), Compare, "For vendors".

- [ ] **Step 1:** `format.test.ts`: `formatInr(1499) === "₹1,499"`, `formatInr(100000) === "₹1,00,000"`, `planPriceLabel({priceInr:499,billingPeriod:1,perUser:true}) === "₹499 /user/mo"`, `planPriceLabel({priceInr:null,...}) === "Contact vendor"`, `planPriceLabel({priceInr:0,...}) === "Free"`.
- [ ] **Step 2:** `npm i -D vitest && npm test` → FAIL. **Step 3:** Implement format + theme + components + shell; temporary placeholder pages for routes owned by later tasks.
- [ ] **Step 4:** `npm test` PASS; `npm run build` clean; grep of `web/src` for `#[0-9a-f]{6}` outside `tokens.css` returns nothing.
- [ ] **Step 5:** Commit `feat(web): City Lights theme, shell and shared components`.

### Task 7: Home page with software map

**Files:** Create `web/src/pages/Home.tsx`, `web/src/components/SoftwareMap.tsx`, `web/src/lib/mapLayout.ts`, `web/src/lib/mapLayout.test.ts`

**Produces:** `layoutMap(points: MapPoint[], width: number, height: number): PlacedPoint[]` — deterministic: each category group gets a cluster centre on a fixed 6-slot arrangement; points placed around it by a hash of `id` (golden-angle spiral); `radius = 1.5 + 2.5 * log10(reviewCount+1)`; `brightness = 0.25 + 0.75 * rating/5`.

- [ ] **Step 1:** Tests: same input → same output; all points inside bounds; brightness monotonic in rating; empty input → `[]`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** `SoftwareMap` canvas (DPR-aware, resize observer, twinkle via rAF unless reduced-motion, hover tooltip with name/category/score, click navigates `/p/:slug`, keyboard-accessible fallback list visually hidden). Home sections in order: map hero with headline + search + group legend; stats strip; category groups grid; Top rated (8); Featured (6); "How Findly scores" (3 dimensions + Bayesian note); vendor CTA band.
- [ ] **Step 4:** `npm run build` clean. Commit `feat(web): home with software map`.

### Task 8: Categories index and category page with constellation grid

**Files:** Create `web/src/pages/Categories.tsx`, `web/src/pages/Category.tsx`, `web/src/components/ConstellationGrid.tsx`

- `/categories`: groups as sections, each category a card with icon, description, product count; quick filter input.
- `/c/:slug`: header (name, description, stats), `ConstellationGrid` (SVG, 4 labelled quadrants Leaders top-right / High performers top-left / Contenders bottom-right / Niche bottom-left; x = presence, y = satisfaction; points glow, hover label, click → product), Leaders strip, then the search results component from Task 9 pre-filtered by `categorySlugs=[slug]`. Grid with < 2 points shows "Not enough reviewed products to plot yet". Unknown slug → not-found screen.
- [ ] **Step 1:** Build both pages (Task 9's `<SearchResults>` is consumed; if building before Task 9, render a simple ListingCard list and swap in Task 9).
- [ ] **Step 2:** `npm run build` clean. Commit `feat(web): categories index and category page`.

### Task 9: Search page with facets

**Files:** Create `web/src/pages/Search.tsx`, `web/src/components/SearchResults.tsx`, `web/src/components/FacetSidebar.tsx`, `web/src/lib/searchParams.ts`, `web/src/lib/searchParams.test.ts`

**Produces:** `parseSearch(params: URLSearchParams): SearchState` / `toQuery(state: SearchState): string` — URL is the source of truth (`q, cat (repeatable), pricing, minRating, trial, deployment, size, minPrice, maxPrice, sort, page`); `<SearchResults initial?: Partial<SearchState> lockCategory?: string />`.

- [ ] **Step 1:** Tests: round-trip `toQuery(parseSearch(x))` stable; repeated `cat` parsed to array; invalid numbers dropped; page defaults to 1.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI: facet sidebar with counts (categories, pricing, deployment, company size, rating ≥, free trial, price range), active-filter chips with clear-all, sort select, row cards, pager, empty state with "Clear filters", mobile: sidebar becomes a drawer.
- [ ] **Step 4:** Build clean; commit `feat(web): search with facets`.

### Task 10: Product page

**Files:** Replace `web/src/pages/ListingDetail.tsx` with `web/src/pages/Product.tsx`; create `web/src/components/product/{ProductHeader,Gallery,PricingPlans,FeatureList,ReviewsPanel,RatingBars,LeadCard,Alternatives}.tsx`

- Header: logo, name, vendor, categories, GlowScore lg + count, CTAs "Request demo" (scroll to LeadCard), "Visit website", "Add to compare".
- Tabs (hash-synced `#overview|#pricing|#features|#reviews|#alternatives`): Overview (description, gallery with lightbox, attributes: deployment, company sizes, languages, support, HQ, founded, integrations chips); Pricing (plan cards, popular highlighted, INR); Features (grouped ✓/–); Reviews (rating bars from distribution + 3 dimension scores + paged review list with pros/cons); Alternatives (cards).
- Sticky LeadCard (existing lead POST, unchanged API) on desktop; bottom sheet button on mobile.
- Each tab has an empty state per Review Focus #2.
- [ ] **Step 1:** Build. **Step 2:** `npm run build` clean; commit `feat(web): rich product page`.

### Task 11: Compare page

**Files:** Replace `web/src/pages/Compare.tsx`

- Columns per product (2–4): header with logo/score/CTA; rows: overall + 3 dimensions (best per row glows), starting price (lowest glows), free trial, deployment, company sizes, plans list, features matrix (union of feature names grouped; ✓ / –), integrations count. "Add product" slot opens a search-as-you-type picker (uses `/catalog/listings?search=`). URL `?ids=` stays the source of truth.
- [ ] **Step 1:** Build. **Step 2:** Build clean; commit `feat(web): feature-matrix compare`.

### Task 12: Restyle vendor portal and admin

**Files:** Modify `web/src/pages/VendorPortal.tsx`, `web/src/pages/Admin.tsx` — swap old class names to the new components/tokens, prices in INR, no behaviour change.
- [ ] **Step 1:** Restyle. **Step 2:** Build clean; commit `style(web): vendor portal and admin on City Lights`.

### Task 13: End-to-end verification

- [ ] **Step 1:** Fresh DB: `docker compose down -v && docker compose up -d`, run migrations, start API and `npm run dev`.
- [ ] **Step 2:** `dotnet test` (unit + integration) all pass; `npm test` + `npm run build` pass.
- [ ] **Step 3:** In a real browser at 1440px and 390px: visit `/`, `/categories`, `/c/crm`, `/search?q=crm&deployment=1`, `/p/<seeded slug>` (every tab), `/compare?ids=a,b,c`, `/vendor`, `/admin`, `/c/nope`, `/p/nope`, `/l/<slug>`; submit a lead; screenshot each. Console shows no errors.
- [ ] **Step 4:** Fix anything found (each fix its own commit). Update `Svc-Findly/README.md` (new endpoints, seed command) and replace the template `web/README.md` with run instructions.
- [ ] **Step 5:** Commit `docs: stage 1 run instructions`.
