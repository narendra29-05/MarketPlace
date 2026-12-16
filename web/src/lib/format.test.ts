import { describe, expect, it } from "vitest";
import { compactCount, formatInr, planPriceLabel, pluralize, startingPriceLabel } from "./format";

const plan = { priceInr: 499, billingPeriod: 1, perUser: true } as const;

describe("formatInr", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInr(1499)).toBe("₹1,499");
    expect(formatInr(100000)).toBe("₹1,00,000");
    expect(formatInr(12345678)).toBe("₹1,23,45,678");
  });

  it("keeps paise only when present", () => {
    expect(formatInr(299.5)).toBe("₹299.50");
    expect(formatInr(0)).toBe("₹0");
  });
});

describe("planPriceLabel", () => {
  it("labels per-user monthly plans", () => {
    expect(planPriceLabel(plan)).toBe("₹499 /user/mo");
  });

  it("labels yearly and one-time plans", () => {
    expect(planPriceLabel({ priceInr: 4999, billingPeriod: 2, perUser: false })).toBe("₹4,999 /yr");
    expect(planPriceLabel({ priceInr: 25000, billingPeriod: 3, perUser: false })).toBe("₹25,000 one-time");
  });

  it("says Contact vendor when there is no price", () => {
    expect(planPriceLabel({ ...plan, priceInr: null })).toBe("Contact vendor");
  });

  it("says Free when the price is zero", () => {
    expect(planPriceLabel({ ...plan, priceInr: 0 })).toBe("Free");
  });
});

describe("startingPriceLabel", () => {
  it("reads startingPriceInr", () => {
    expect(startingPriceLabel({ startingPriceInr: 0, pricingType: 2 })).toBe("Free");
    expect(startingPriceLabel({ startingPriceInr: 299, pricingType: 3 })).toBe("From ₹299 /mo");
    expect(startingPriceLabel({ startingPriceInr: null, pricingType: 4 })).toBe("Contact vendor");
    expect(startingPriceLabel({ startingPriceInr: null, pricingType: 1 })).toBe("Free");
  });
});

describe("pluralize and compactCount", () => {
  it("pluralizes simple words", () => {
    expect(pluralize(1, "review")).toBe("1 review");
    expect(pluralize(530, "review")).toBe("530 reviews");
    expect(pluralize(2, "category", "categories")).toBe("2 categories");
  });

  it("groups counts en-IN", () => {
    expect(compactCount(100000)).toBe("1,00,000");
  });
});
