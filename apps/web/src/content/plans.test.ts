import { describe, expect, it } from "vitest";

import {
  countsForCredits,
  keepsMargin,
  monthlyPlans,
  priceCents,
  providerCents,
  topUpCards,
  topUpSliderPacks,
  topUps,
  ultraTiers,
  yearlyDiscount,
  yearlyPriceCents,
} from "./plans";

describe("plan prices", () => {
  it("keeps a margin on every monthly plan and discounted top-up", () => {
    for (const pack of [...monthlyPlans, ...topUps]) {
      expect(keepsMargin(pack.credits, pack.discount)).toBe(true);
      expect(pack.priceCents).toBe(priceCents(pack.credits, pack.discount));
      expect(pack.priceCents).toBeGreaterThan(providerCents(pack.credits));
      const counts = countsForCredits(pack.credits);
      expect(counts.images).toBeGreaterThan(0);
      expect(counts.videos).toBeGreaterThanOrEqual(0);
    }
  });

  it("counts Creator from Recraft V4.1 Pro and a 5-second Genjutsu clip, with a caption on each post", () => {
    expect(countsForCredits(1900)).toEqual({ images: 65, videos: 9 });
    expect(monthlyPlans.map((plan) => plan.accounts)).toEqual([
      ["1 Facebook Page", "1 Instagram", "1 Threads"],
      ["2 Facebook Pages", "2 Instagram", "2 Threads"],
      ["4 Facebook Pages", "4 Instagram", "4 Threads"],
      ["Unlimited Facebook Pages", "Unlimited Instagram", "Unlimited Threads"],
    ]);
    expect(monthlyPlans.find((plan) => plan.id === "agency")?.priceCents).toBe(19900);
    expect(topUpCards.map((pack) => pack.credits)).toEqual([100, 200, 500, 1000, 2000, 4000]);
    expect(topUpSliderPacks.map((pack) => pack.credits)).toEqual([
      5000, 7000, 9000, 11000, 13000, 15000, 17000, 19000, 21000, 23000, 25000, 100000,
    ]);
    expect(topUps.find((pack) => pack.id === "top-250")?.priceCents).toBe(21250);
    expect(topUps.find((pack) => pack.id === "top-1000")?.priceCents).toBe(85000);
  });

  it("prices a year at 15% off the same credits and still above model cost", () => {
    expect(yearlyDiscount).toBe(0.15);
    for (const plan of monthlyPlans) {
      const yearly = yearlyPriceCents(plan.credits);
      expect(yearly).toBe(priceCents(plan.credits, yearlyDiscount));
      expect(yearly).toBeLessThan(plan.priceCents);
      expect(keepsMargin(plan.credits, yearlyDiscount)).toBe(true);
      expect(yearly).toBeGreaterThan(providerCents(plan.credits));
    }
    expect(yearlyPriceCents(1900)).toBe(1615);
  });

  it("prices Ultra 3K, 6K, and 9K above model cost, with each step more expensive", () => {
    expect(ultraTiers.map((tier) => tier.credits)).toEqual([3000, 6000, 9000]);
    let previous = 0;
    for (const tier of ultraTiers) {
      const monthly = priceCents(tier.credits, 0);
      const yearly = yearlyPriceCents(tier.credits);
      expect(monthly).toBe(tier.credits);
      expect(yearly).toBeGreaterThan(providerCents(tier.credits));
      expect(keepsMargin(tier.credits, yearlyDiscount)).toBe(true);
      expect(monthly).toBeGreaterThan(previous);
      previous = monthly;
    }
  });
});
