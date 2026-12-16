/**
 * Layout of the home-page software map: every product is a point of light, clustered
 * by category group like towns seen from orbit. Pure and deterministic, so the same
 * catalogue always draws the same map, and adding a product disturbs only its own town.
 */
import type { MapPoint } from "../api";

export interface PlacedPoint extends MapPoint {
  x: number;
  y: number;
  /** Core radius in CSS px: 1.5 + 2.5 * log10(reviewCount + 1). */
  radius: number;
  /** 0.25 (unrated) .. 1 (rated 5). */
  brightness: number;
  /** 0..1, stable per product; offsets its twinkle so lights never pulse in step. */
  phase: number;
}

export interface Cluster {
  name: string;
  /** Cluster centre in CSS px. */
  x: number;
  y: number;
  /** Outer radius the cluster's points are spread over. */
  spread: number;
  count: number;
}

/** Points never sit closer to the edge than this (room for their halo). */
export const MAP_PADDING_MIN = 12;

const GOLDEN_ANGLE = (137.508 * Math.PI) / 180;
/** A cluster spreads as if it had at least this many points, so small towns stay compact. */
const MIN_DENSITY = 8;

/** Six town sites, as fractions of width/height. Irregular on purpose: it is a landscape, not a table. */
const LANDSCAPE_SLOTS: [number, number][] = [
  [0.17, 0.3],
  [0.5, 0.24],
  [0.83, 0.33],
  [0.2, 0.73],
  [0.51, 0.71],
  [0.81, 0.76],
];

const PORTRAIT_SLOTS: [number, number][] = [
  [0.29, 0.17],
  [0.72, 0.24],
  [0.27, 0.5],
  [0.73, 0.56],
  [0.3, 0.83],
  [0.71, 0.86],
];

export function pointRadius(reviewCount: number): number {
  return 1.5 + 2.5 * Math.log10(Math.max(0, reviewCount) + 1);
}

export function pointBrightness(rating: number): number {
  const r = Math.min(5, Math.max(0, Number(rating) || 0));
  return 0.25 + (0.75 * r) / 5;
}

/** FNV-1a 32-bit — a stable hash, identical in every browser. */
export function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function groupNames(points: MapPoint[]): string[] {
  return [...new Set(points.map(p => p.categoryGroup))].sort((a, b) => a.localeCompare(b, "en"));
}

interface Slot {
  fx: number;
  fy: number;
}

/** Slot sites for n groups: the fixed six for ≤ 6, otherwise a staggered grid that scales. */
function slotSites(n: number, width: number, height: number): { sites: Slot[]; cell: number } {
  const portrait = height > width * 0.9;
  if (n <= 6) {
    const fixed = portrait ? PORTRAIT_SLOTS : LANDSCAPE_SLOTS;
    const cell = portrait ? Math.min(width / 2, height / 3) : Math.min(width / 3, height / 2);
    return { sites: fixed.slice(0, n).map(([fx, fy]) => ({ fx, fy })), cell };
  }
  const cols = Math.max(2, Math.round(Math.sqrt((n * width) / height)));
  const rows = Math.ceil(n / cols);
  const sites: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const stagger = (row % 2 === 0 ? -0.18 : 0.18) / cols;
    sites.push({
      fx: Math.min(1 - 0.5 / cols, Math.max(0.5 / cols, (col + 0.5) / cols + stagger)),
      fy: (row + 0.5) / rows,
    });
  }
  return { sites, cell: Math.min(width / cols, height / rows) };
}

/** Cluster centres and spreads, one per distinct category group, in sorted-name order. */
export function layoutClusters(points: MapPoint[], width: number, height: number): Cluster[] {
  const names = groupNames(points);
  const { sites, cell } = slotSites(names.length, width, height);
  const spread = cell * 0.36;
  return names.map((name, i) => ({
    name,
    x: sites[i].fx * width,
    y: sites[i].fy * height,
    spread,
    count: points.filter(p => p.categoryGroup === name).length,
  }));
}

/**
 * Places each point on a golden-angle spiral around its group's centre. Points are ranked
 * within the group by a hash of their id, so the order does not depend on the API's order.
 */
export function layoutMap(points: MapPoint[], width: number, height: number): PlacedPoint[] {
  if (points.length === 0 || width <= 0 || height <= 0) return [];

  const clusters = layoutClusters(points, width, height);
  const maxRadius = Math.max(...points.map(p => pointRadius(p.reviewCount)));
  const pad = Math.max(MAP_PADDING_MIN, maxRadius);
  const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

  const placed: PlacedPoint[] = [];
  for (const cluster of clusters) {
    const members = points
      .filter(p => p.categoryGroup === cluster.name)
      .map(p => ({ p, h: stableHash(`p${p.id}`) }))
      .sort((a, b) => a.h - b.h || a.p.id - b.p.id);
    const step = cluster.spread / Math.sqrt(Math.max(members.length, MIN_DENSITY));
    const turn = (stableHash(cluster.name) / 0x100000000) * Math.PI * 2;

    members.forEach(({ p, h }, k) => {
      const angle = turn + k * GOLDEN_ANGLE;
      const r = step * Math.sqrt(k + 0.5);
      placed.push({
        ...p,
        x: clamp(cluster.x + Math.cos(angle) * r, pad, width - pad),
        // Slightly flattened: towns on a plain read wider than tall.
        y: clamp(cluster.y + Math.sin(angle) * r * 0.82, pad, height - pad),
        radius: pointRadius(p.reviewCount),
        brightness: pointBrightness(p.rating),
        phase: (h % 10007) / 10007,
      });
    });
  }
  return placed;
}
