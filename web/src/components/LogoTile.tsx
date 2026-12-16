import { useState } from "react";

export type LogoTileSize = "sm" | "md" | "lg" | "xl";

export interface LogoTileProps {
  name: string;
  /** Logo image URL (e.g. `/media/logos/x.svg`). Falls back to initials when missing or broken. */
  src?: string | null;
  size?: LogoTileSize;
  className?: string;
}

function toneOf(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % 4;
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

/** Square product mark. Decorative: the product name is always rendered next to it. */
export function LogoTile({ name, src, size = "md", className = "" }: LogoTileProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && failedSrc !== src;

  return (
    <span
      className={`logo-tile logo-tile--${size} ${showImage ? "" : `logo-tile--tone-${toneOf(name)}`} ${className}`.trim()}
      aria-hidden="true"
    >
      {showImage ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(src)} />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
