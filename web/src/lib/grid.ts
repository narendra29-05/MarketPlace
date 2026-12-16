/**
 * Pure helpers for the category page: the constellation grid's scales and label placement,
 * and the categories index filter.
 */
import type { Category } from "../api";

export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * A two-piece linear scale: the median of `values` lands in the middle of [from, to], the
 * smallest value at `from` and the largest at `to`. The quadrant lines then sit at the centre
 * of the plane and points spread over each half, even when the values bunch together.
 * `from` may be greater than `to` (SVG y grows downwards). Values outside the data are clamped.
 */
export function splitScale(values: number[], from: number, to: number): (value: number) => number {
  const mid = (from + to) / 2;
  if (values.length === 0) return () => mid;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const m = median(values);
  return (value: number) => {
    const v = Math.min(hi, Math.max(lo, value));
    if (v === m) return mid;
    if (v < m) return m === lo ? mid : from + ((v - lo) / (m - lo)) * (mid - from);
    return hi === m ? mid : mid + ((v - m) / (hi - m)) * (to - mid);
  };
}

export interface LabelBox {
  id: number;
  /** Top-left corner and size, in the same units for every box. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Higher shows first; anything above 0 is a priority (leader) label. */
  priority: number;
}

export function boxesOverlap(a: LabelBox, b: LabelBox): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/**
 * Which labels to draw. If no two labels collide, all of them. Otherwise only priority labels,
 * in priority order, skipping any that would cover one already placed.
 */
export function visibleLabels(boxes: LabelBox[]): Set<number> {
  const collides = boxes.some((a, i) => boxes.some((b, j) => j > i && boxesOverlap(a, b)));
  if (!collides) return new Set(boxes.map(b => b.id));
  const placed: LabelBox[] = [];
  for (const box of boxes.filter(b => b.priority > 0).sort((a, b) => b.priority - a.priority)) {
    if (!placed.some(p => boxesOverlap(p, box))) placed.push(box);
  }
  return new Set(placed.map(b => b.id));
}

/** Categories whose name or description contains every word of the query (case-insensitive). */
export function filterCategories<T extends Pick<Category, "name" | "description">>(categories: T[], query: string): T[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return categories;
  return categories.filter(c => {
    const text = `${c.name} ${c.description ?? ""}`.toLowerCase();
    return words.every(w => text.includes(w));
  });
}

/** Fragment id for a category group's section on /categories, e.g. "group-sales-marketing". */
export function groupAnchor(groupName: string): string {
  const slug = groupName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `group-${slug || "more"}`;
}
