import { describe, expect, it } from "vitest";
import type { MapPoint } from "../api";
import { MAP_PADDING_MIN, layoutClusters, layoutMap, pointBrightness, pointRadius } from "./mapLayout";

const GROUPS = ["Sales & Marketing", "Finance", "IT & Security", "Operations", "Customer", "People"];

function seedPoints(count: number, groups = GROUPS): MapPoint[] {
  return Array.from({ length: count }, (_, i) => ({
    id: 100 + i * 7,
    slug: `p-${i}`,
    name: `Product ${i}`,
    categoryGroup: groups[i % groups.length],
    rating: (i * 37) % 51 / 10,
    reviewCount: (i * 13) % 40,
  }));
}

describe("layoutMap", () => {
  it("returns [] for empty input", () => {
    expect(layoutMap([], 800, 500)).toEqual([]);
  });

  it("is deterministic: same input gives the same output", () => {
    const points = seedPoints(60);
    expect(layoutMap(points, 900, 520)).toEqual(layoutMap(points, 900, 520));
  });

  it("does not depend on input order", () => {
    const points = seedPoints(40);
    const byId = (a: { id: number }, b: { id: number }) => a.id - b.id;
    const forward = layoutMap(points, 900, 520).sort(byId);
    const reversed = layoutMap([...points].reverse(), 900, 520).sort(byId);
    expect(reversed).toEqual(forward);
  });

  it.each([
    [900, 520],
    [390, 420],
    [1240, 560],
    [200, 120],
  ])("keeps every point inside %ix%i with padding of at least its radius", (width, height) => {
    const placed = layoutMap(seedPoints(120, [...GROUPS, "Analytics", "Design"]), width, height);
    expect(placed).toHaveLength(120);
    for (const p of placed) {
      const pad = Math.max(p.radius, MAP_PADDING_MIN);
      expect(p.x).toBeGreaterThanOrEqual(pad);
      expect(p.x).toBeLessThanOrEqual(width - pad);
      expect(p.y).toBeGreaterThanOrEqual(pad);
      expect(p.y).toBeLessThanOrEqual(height - pad);
    }
  });

  it("uses the brief's size and brightness formulas", () => {
    const [p] = layoutMap([{ id: 1, slug: "a", name: "A", categoryGroup: "Finance", rating: 4, reviewCount: 99 }], 800, 500);
    expect(p.radius).toBeCloseTo(1.5 + 2.5 * 2, 10);
    expect(p.brightness).toBeCloseTo(0.25 + 0.75 * 0.8, 10);
  });

  it("brightness is monotonic in rating", () => {
    let last = -Infinity;
    for (let r = 0; r <= 5; r += 0.25) {
      const b = pointBrightness(r);
      expect(b).toBeGreaterThan(last);
      last = b;
    }
    expect(pointBrightness(0)).toBeCloseTo(0.25);
    expect(pointBrightness(5)).toBeCloseTo(1);
  });

  it("radius grows with review count", () => {
    expect(pointRadius(0)).toBeCloseTo(1.5);
    expect(pointRadius(10)).toBeLessThan(pointRadius(100));
  });

  it("clusters each group around its own centre", () => {
    const points = seedPoints(60);
    const placed = layoutMap(points, 1000, 560);
    const clusters = layoutClusters(points, 1000, 560);
    expect(clusters).toHaveLength(6);
    for (const p of placed) {
      const own = clusters.find(c => c.name === p.categoryGroup)!;
      const ownDist = Math.hypot(p.x - own.x, p.y - own.y);
      for (const other of clusters) {
        if (other.name === p.categoryGroup) continue;
        expect(ownDist).toBeLessThan(Math.hypot(p.x - other.x, p.y - other.y));
      }
    }
  });

  it("assigns slots from sorted group names, not input order", () => {
    const a = layoutClusters(seedPoints(12), 900, 520);
    const b = layoutClusters(seedPoints(12).reverse(), 900, 520);
    expect(b).toEqual(a);
    expect(a.map(c => c.name)).toEqual([...GROUPS].sort((x, y) => x.localeCompare(y)));
  });

  it("adding a product leaves other groups untouched", () => {
    const points = seedPoints(30);
    const before = layoutMap(points, 900, 520);
    const after = layoutMap(
      [...points, { id: 9999, slug: "new", name: "New", categoryGroup: "Finance", rating: 4, reviewCount: 3 }],
      900,
      520,
    );
    for (const p of before.filter(p => p.categoryGroup !== "Finance")) {
      expect(after.find(q => q.id === p.id)).toEqual(p);
    }
  });
});
