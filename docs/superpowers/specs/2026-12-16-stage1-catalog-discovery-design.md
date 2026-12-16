# Stage 1 — Catalog & Discovery ("City Lights")

Date: 2026-12-16 · Branch: `feature/marketplace-v1`

## Intent

Findly must compete with TechJockey and G2: a software marketplace where Indian businesses
discover, compare, (later) buy software, and where vendors get leads that flow into a CRM and an
AI SDR. Findly is greenfield — anything may change.

The full programme, in order (each finished before the next starts):

1. **Catalog & discovery** ← this document
2. Buyers & reviews (accounts, write-a-review, verified badges)
3. Store (plans, cart, Razorpay test checkout, orders, GST invoices, INR)
4. Vendor portal (products, plans, leads pipeline, orders, analytics)
5. CRM connection (target CRM still to be decided by the owner)
6. AI SDR (vendor-side vs buyer-side still to be decided by the owner)
7. Admin (moderation, payouts, platform metrics)

Stage 1 makes the site *look and feel* like a credible, full marketplace: rich data, every discovery
screen, and a distinctive visual identity.

## Goals

- A browsing experience that holds up next to G2 / TechJockey: home, all-categories, category
  page with leaders, search with facets, rich product page, alternatives, compare.
- Realistic seed data so the site is never empty.
- A new, non-blue visual identity the owner asked for (reference: night satellite photo of city
  lights — near-black ground, warm amber/gold points of light).
- INR pricing throughout.

## Non-goals (later stages)

Buyer login, writing reviews from the UI, cart/checkout, CRM, AI SDR, vendor-portal features.
Vendor portal and admin pages get the new theme only, no new behaviour.

## Anti-goals

- Generic "SaaS template" look; any blue/indigo/purple primary.
- Pages that look full but break with no data (every list has an empty state).
- Fake data presented as real-world brands: seed products are fictional brands (owner's
  call can override).

## Approaches considered

1. **Extend the current .NET + React stack** (chosen) — keeps working vendor/lead/review/moderation
   flows and 67 passing tests; add tables + endpoints; rewrite the web UI.
2. Rewrite on Next.js full-stack — better SEO, but throws away a working backend and tests; SEO
   can come later via prerendering.
3. Headless marketplace SaaS — fast, but blocks the CRM / AI SDR integration and custom store.

## Visual identity — "City Lights" (my call, from the owner's reference)

- **Ground:** warm near-black `#0B0806`; surfaces `#15100B` / `#1D1710`; hairlines
  `rgba(255,196,112,.09)`.
- **Light:** amber `#FFB547` (primary), gold glow `#FFD58A`, ember `#FF7A3D` (alerts/hot),
  sage `#A8D08D` (success). Text `#F5ECDD`, muted `#A3937D`. No blue anywhere.
- **Type:** Fraunces (display headlines), Inter (UI), JetBrains Mono (numbers, prices, scores).
- **Signature motifs:**
  - *Software map* hero: a canvas of glowing points; each point is a product clustered by
    category; brightness = rating, size = review count; hover reveals the name, click opens it.
  - *Glow score*: ratings drawn as a light that brightens with score, not plain stars only.
  - *Constellation grid* on category pages: the G2-style quadrant (satisfaction × market
    presence) drawn as lit points on a dark plane — Leaders / High performers / Contenders /
    Niche.
- Motion: slow twinkle on map points, glow-on-hover; respects `prefers-reduced-motion`.
- Light mode is not in scope.

## Data model additions (new migrations 012+)

- `Categories`: `GroupName` (e.g. "Sales & Marketing"), `Icon` (emoji/glyph key), `SortOrder`.
  Expand seed to ~24 categories in ~6 groups.
- `Listings`: `Deployment` flags (Cloud / On-premise / Mobile), `CompanySizes` flags
  (Small / Mid / Enterprise), `Languages`, `SupportOptions`, `IsFeatured`, `HeadquartersCountry`.
  Prices are INR.
- `ListingMedia` (ListingId, Kind = screenshot|video, Url, Caption, SortOrder).
- `ListingFeatures` (ListingId, GroupName, Name, Included bit).
- `PricingPlans` (ListingId, Name, PriceInr, BillingPeriod month|year|one-time, PerUser bit,
  Highlights text, IsPopular, SortOrder) — stage 3 makes these purchasable.
- `ListingIntegrations` (ListingId, Name).
- Seed script: ~15 fictional vendors, ~60 products across all categories, plans, features,
  media (generated SVG screenshots/logos served from `web/public`), ~500 approved reviews with
  realistic spread; listing rating aggregates recomputed by the seed.

## API additions (`/api/v1/catalog`)

- `GET home` — counts (products, reviews, categories), featured, top-rated, trending categories,
  map points (id, slug, name, category group, rating, reviewCount).
- `GET categories` — now grouped, with product counts.
- `GET categories/{slug}` — category + stats + grid points (satisfaction, presence, quadrant).
- `GET listings` — adds filters: `categorySlugs[]`, `minPrice/maxPrice`, `deployment`,
  `companySize`, `freeTrial`; returns facet counts.
- `GET listings/{slug}` — adds media, features, plans, integrations, rating distribution (1–5).
- `GET listings/{slug}/alternatives` — same-category listings ranked by rating.
- `GET compare` — adds plans + features for a feature-matrix compare.

Quadrant rule (my call): satisfaction = Bayesian-weighted average rating; presence =
log(reviewCount+1) normalised within category; split at category medians.

## Screens

| Route | Screen |
|---|---|
| `/` | Home: software-map hero + search, stats strip, category groups, top rated, featured, "how Findly scores", vendor CTA |
| `/categories` | All categories by group with counts |
| `/c/:slug` | Category: header, constellation grid, leaders list, filters + results |
| `/search` | Search results with facet sidebar, sort, pagination, active-filter chips |
| `/p/:slug` | Product: header (logo, glow score, CTAs), tabs Overview · Pricing · Features · Reviews · Alternatives; sticky lead card |
| `/compare` | Side-by-side: scores, pricing plans, feature matrix with ✓/–, "winner" highlights |
| `/vendor`, `/admin` | Restyled only |

Old `/l/:slug` redirects to `/p/:slug`.

## Testing / done means

- Unit tests for new services (quadrant math, facets, alternatives); integration tests for new
  endpoints against the SQL container.
- `npm run build` clean; full stack run locally; every screen checked in a real browser at
  desktop and mobile width, with screenshots.

## Left to the builder

Component structure, CSS organisation, exact copy, SVG art for logos/screenshots.
