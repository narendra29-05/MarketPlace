/**
 * Dev-only component gallery at /__ui (not routed in production builds).
 * Renders the shared components against live /catalog/home data for visual checks.
 */
import { useEffect, useState } from "react";
import { catalog, type CatalogHome } from "../api";
import { EmptyState } from "../components/EmptyState";
import { GlowScore } from "../components/GlowScore";
import { ListingCard } from "../components/ListingCard";
import { LogoTile } from "../components/LogoTile";
import { Pager } from "../components/Pager";
import { Section } from "../components/Section";
import { StatStrip } from "../components/StatStrip";
import { TabPanel, Tabs } from "../components/Tabs";
import { compactCount, formatInr } from "../lib/format";

export default function UiGallery() {
  const [home, setHome] = useState<CatalogHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState("rows");
  const [page, setPage] = useState(3);

  useEffect(() => {
    catalog.home().then(setHome, (reason: Error) => setError(reason.message));
  }, []);

  return (
    <div className="container">
      <Section title="Component gallery" lede="Shared components on live catalog data.">
        {error && <EmptyState title="The catalog API didn't answer" body={error} compact />}
        {home && (
          <StatStrip
            items={[
              { value: compactCount(home.stats.products), label: "Products" },
              { value: compactCount(home.stats.reviews), label: "Verified reviews" },
              { value: compactCount(home.stats.categories), label: "Categories" },
              { value: formatInr(100000), label: "Indian grouping" },
            ]}
          />
        )}
      </Section>

      <Section title="Glow score" lede="Brightness follows the rating; zero shows no light.">
        <div style={{ display: "flex", gap: 48, alignItems: "center", flexWrap: "wrap" }}>
          <GlowScore value={4.8} size="lg" count={212} />
          <GlowScore value={4.3} size="md" count={57} />
          <GlowScore value={3.1} size="md" count={9} />
          <GlowScore value={2.2} size="sm" count={4} />
          <GlowScore value={0} size="md" count={0} />
          <LogoTile name="Kinara CRM" size="xl" />
          <LogoTile name="Pipe Sutra" size="lg" src="/missing.svg" />
        </div>
      </Section>

      <Section title="Listing cards" lede="Rows for results, tiles for grids.">
        <Tabs
          label="Card variants"
          idBase="gallery"
          value={tab}
          onChange={setTab}
          items={[
            { id: "rows", label: "Rows", count: home?.topRated.length },
            { id: "tiles", label: "Tiles", count: home?.featured.length },
            { id: "empty", label: "Empty" },
          ]}
        />
        <TabPanel id="rows" idBase="gallery" active={tab === "rows"}>
          <div style={{ display: "grid", gap: 12 }}>
            {home?.topRated.slice(0, 4).map(listing => <ListingCard key={listing.id} listing={listing} />)}
          </div>
        </TabPanel>
        <TabPanel id="tiles" idBase="gallery" active={tab === "tiles"}>
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {home?.featured.map(listing => <ListingCard key={listing.id} listing={listing} variant="tile" />)}
          </div>
        </TabPanel>
        <TabPanel id="empty" idBase="gallery" active={tab === "empty"}>
          <EmptyState
            title="No products match these filters"
            body="Remove a filter or widen the price range to see more."
            action={<button className="btn btn--outline">Clear filters</button>}
          />
        </TabPanel>
        <Pager page={page} totalPages={12} onPage={setPage} />
      </Section>
    </div>
  );
}
