import { describe, expect, it } from "vitest";
import type { Category } from "../api";
import { boxesOverlap, filterCategories, groupAnchor, median, splitScale, visibleLabels, type LabelBox } from "./grid";

describe("median", () => {
  it("is NaN for no values", () => {
    expect(median([])).toBeNaN();
  });
  it("takes the middle of an odd list, in any order", () => {
    expect(median([0.9, 0.1, 0.5])).toBe(0.5);
  });
  it("averages the two middles of an even list", () => {
    expect(median([0.8493, 0.8599, 0.8541, 0.8214])).toBeCloseTo(0.8517, 4);
  });
});

describe("splitScale", () => {
  it("maps the median to the middle of the range and the extremes to its ends", () => {
    const scale = splitScale([0.2, 0.7, 0.8, 0.9], 0, 100);
    expect(scale(0.75)).toBeCloseTo(50);
    expect(scale(0.2)).toBeCloseTo(0);
    expect(scale(0.9)).toBeCloseTo(100);
  });
  it("is linear within each half", () => {
    const scale = splitScale([0, 0.5, 0.6, 1], 0, 100); // median 0.55
    expect(scale(0.275)).toBeCloseTo(25);
    expect(scale(0.775)).toBeCloseTo(75);
  });
  it("works for an inverted range (SVG y grows downwards)", () => {
    const scale = splitScale([0.2, 0.4, 0.6], 300, 0);
    expect(scale(0.4)).toBeCloseTo(150);
    expect(scale(0.6)).toBeCloseTo(0);
  });
  it("puts every value in the middle when all values are equal or there is one", () => {
    expect(splitScale([0.5, 0.5], 0, 10)(0.5)).toBe(5);
    expect(splitScale([0.3], 0, 10)(0.3)).toBe(5);
  });
  it("keeps values out of range inside the range", () => {
    const scale = splitScale([0.2, 0.4, 0.6], 0, 100);
    expect(scale(0)).toBe(0);
    expect(scale(1)).toBe(100);
  });
});

describe("boxesOverlap", () => {
  const a: LabelBox = { id: 1, x: 0, y: 0, width: 10, height: 10, priority: 0 };
  it("detects overlap and its absence", () => {
    expect(boxesOverlap(a, { ...a, id: 2, x: 5, y: 5 })).toBe(true);
    expect(boxesOverlap(a, { ...a, id: 2, x: 10, y: 0 })).toBe(false);
    expect(boxesOverlap(a, { ...a, id: 2, x: 0, y: 12 })).toBe(false);
  });
});

describe("visibleLabels", () => {
  const box = (id: number, x: number, priority: number): LabelBox => ({ id, x, y: 0, width: 40, height: 14, priority });

  it("shows every label when none collide", () => {
    expect([...visibleLabels([box(1, 0, 0), box(2, 50, 0), box(3, 100, 1)])].sort()).toEqual([1, 2, 3]);
  });
  it("shows only the priority labels once any two collide", () => {
    expect([...visibleLabels([box(1, 0, 1), box(2, 20, 0), box(3, 200, 0)])]).toEqual([1]);
  });
  it("drops later priority labels that collide with an earlier one", () => {
    expect([...visibleLabels([box(1, 0, 1), box(2, 10, 1), box(3, 200, 1), box(4, 205, 0)])]).toEqual([1, 3]);
  });
  it("is empty for no labels", () => {
    expect(visibleLabels([]).size).toBe(0);
  });
});

describe("filterCategories", () => {
  const cat = (name: string, description: string | null): Category => ({
    id: name.length,
    name,
    slug: name.toLowerCase(),
    description,
    iconUrl: null,
    isActive: true,
    groupName: "Finance",
    icon: null,
    productCount: 1,
  });
  const all = [cat("Payroll", "Salary, PF and ESI"), cat("Accounting", "GST invoicing and books"), cat("HR", null)];

  it("returns everything for an empty or blank query", () => {
    expect(filterCategories(all, "  ")).toHaveLength(3);
  });
  it("matches name or description, ignoring case and outer spaces", () => {
    expect(filterCategories(all, " gst ").map(c => c.name)).toEqual(["Accounting"]);
    expect(filterCategories(all, "PAY").map(c => c.name)).toEqual(["Payroll"]);
  });
  it("needs every word to match somewhere", () => {
    expect(filterCategories(all, "salary esi").map(c => c.name)).toEqual(["Payroll"]);
    expect(filterCategories(all, "salary gst")).toEqual([]);
  });
});

describe("groupAnchor", () => {
  it("turns a group name into a stable fragment id", () => {
    expect(groupAnchor("Sales & Marketing")).toBe("group-sales-marketing");
    expect(groupAnchor("IT & Security")).toBe("group-it-security");
    expect(groupAnchor("People")).toBe("group-people");
  });
});
