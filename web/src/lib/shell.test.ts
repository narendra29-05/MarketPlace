import { describe, expect, it } from "vitest";
import { flagLabels, DEPLOYMENT, searchQuery, type Category } from "../api";
import { pageWindow } from "./paging";
import { groupCategories } from "./useCategories";

const category = (id: number, name: string, groupName: string | null, productCount = 1): Category => ({
  id,
  name,
  slug: name.toLowerCase(),
  description: null,
  iconUrl: null,
  isActive: true,
  groupName,
  icon: null,
  productCount,
});

describe("searchQuery", () => {
  it("repeats categorySlugs and drops empty values", () => {
    expect(searchQuery({ search: "crm", categorySlugs: ["crm", "help-desk"], page: 2, minPrice: undefined })).toBe(
      "search=crm&categorySlugs=crm&categorySlugs=help-desk&page=2",
    );
  });
});

describe("flagLabels", () => {
  it("lists the set bits", () => {
    expect(flagLabels(5, DEPLOYMENT)).toEqual(["Cloud", "Mobile"]);
  });
});

describe("pageWindow", () => {
  it("keeps first, last and neighbours with gaps", () => {
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });
});

describe("groupCategories", () => {
  it("groups in display order and sorts names", () => {
    const groups = groupCategories([
      category(1, "Payroll", "Finance", 3),
      category(2, "CRM", "Sales & Marketing", 4),
      category(3, "Accounting", "Finance", 4),
    ]);
    expect(groups.map(group => group.name)).toEqual(["Sales & Marketing", "Finance"]);
    expect(groups[1].categories.map(c => c.name)).toEqual(["Accounting", "Payroll"]);
    expect(groups[1].productCount).toBe(7);
  });
});
