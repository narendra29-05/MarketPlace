import type { CSSProperties } from "react";
import { formatRating, pluralize } from "../lib/format";

export type GlowScoreSize = "sm" | "md" | "lg";

export interface GlowScoreProps {
  /** Average rating 0–5. 0 (or count 0) renders "No ratings yet". */
  value: number;
  size?: GlowScoreSize;
  /** Review count; shown under / beside the score when given. */
  count?: number;
  className?: string;
}

/**
 * A rating drawn as a point of light: the mono number sits in a radial glow whose
 * opacity is value / 5, so better products literally shine brighter.
 */
export function GlowScore({ value, size = "md", count, className = "" }: GlowScoreProps) {
  const rating = Number(value) || 0;
  const unrated = rating <= 0 || count === 0;

  if (unrated) {
    return (
      <span className={`glow-score glow-score--${size} glow-score--empty ${className}`.trim()}>
        <span className="glow-score__none">No ratings yet</span>
      </span>
    );
  }

  const clamped = Math.min(5, Math.max(0, rating));
  const label = `Rated ${formatRating(clamped)} out of 5${count != null ? `, from ${pluralize(count, "review")}` : ""}`;

  return (
    <span
      className={`glow-score glow-score--${size} ${className}`.trim()}
      style={{ "--glow": (clamped / 5).toFixed(3) } as CSSProperties}
      role="img"
      aria-label={label}
    >
      <span className="glow-score__light" aria-hidden="true">
        <span className="glow-score__halo" />
        <span className="glow-score__num">{formatRating(clamped)}</span>
      </span>
      {count != null && (
        <span className="glow-score__count" aria-hidden="true">
          {pluralize(count, "review")}
        </span>
      )}
    </span>
  );
}
