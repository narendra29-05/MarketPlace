import { Link } from "react-router-dom";
import type { ListingSummary } from "../api";
import { startingPriceLabel } from "../lib/format";
import { CompareToggle } from "./CompareToggle";
import { GlowScore } from "./GlowScore";
import { LogoTile } from "./LogoTile";

export type ListingCardVariant = "row" | "tile";

export interface ListingCardProps {
  listing: ListingSummary;
  /** row = full-width result line (search, category); tile = grid card (home, alternatives). */
  variant?: ListingCardVariant;
  /** Show the compare toggle (default true). */
  compare?: boolean;
  /** Heading level for the product name (default 3). */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

function TrialNote({ listing }: { listing: ListingSummary }) {
  if (!listing.hasFreeTrial) return null;
  return (
    <span className="listing-card__trial">
      {listing.freeTrialDays ? `${listing.freeTrialDays}-day free trial` : "Free trial"}
    </span>
  );
}

/**
 * A product in a list. The whole card is clickable through the name link; the compare
 * toggle and category links sit above that click area.
 */
export function ListingCard({
  listing,
  variant = "row",
  compare = true,
  headingLevel = 3,
  className = "",
}: ListingCardProps) {
  const Heading = `h${headingLevel}` as const;
  const price = startingPriceLabel(listing);
  const primaryCategory = listing.categories[0];

  return (
    <article className={`listing-card listing-card--${variant} ${className}`.trim()}>
      <LogoTile name={listing.name} src={listing.logoUrl} size={variant === "row" ? "lg" : "md"} />

      <div className="listing-card__body">
        <Heading className="listing-card__name">
          <Link to={`/p/${listing.slug}`} className="listing-card__link">
            {listing.name}
          </Link>
        </Heading>
        {listing.tagline && <p className="listing-card__tagline">{listing.tagline}</p>}
        {variant === "row" && <p className="listing-card__desc">{listing.shortDescription}</p>}
        <div className="listing-card__meta">
          <span className="listing-card__price num">{price}</span>
          <TrialNote listing={listing} />
          {primaryCategory && (
            <Link className="listing-card__category" to={`/c/${primaryCategory.slug}`}>
              {primaryCategory.name}
            </Link>
          )}
          {compare && variant === "tile" && <CompareToggle id={listing.id} name={listing.name} className="listing-card__compare" />}
        </div>
      </div>

      <div className="listing-card__aside">
        <GlowScore value={listing.averageRating} count={listing.reviewCount} size={variant === "row" ? "md" : "sm"} />
        {compare && variant === "row" && <CompareToggle id={listing.id} name={listing.name} />}
      </div>
    </article>
  );
}
