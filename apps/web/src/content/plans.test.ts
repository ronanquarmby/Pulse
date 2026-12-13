import { describe, expect, it } from "vitest";

import {
  countsForCredits,
  keepsMargin,
  maxPackDiscount,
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
      expect(pack.discount).toBeLessThanOrEqual(maxPackDiscount);
      expect(keepsMargin(pack.credits, pack.discount)).toBe(true);
      expect(pack.priceCents).toBe(priceCents(pack.credits, pack.discount));
      expect(pack.priceCents).toBeGreaterThan(providerCents(pack.credits));
      const counts = countsForCredits(pack.credits);
      expect(counts.images).toBeGreaterThan(0);
      expect(counts.videos).toBeGreaterThanOrEqual(0);
    }
  });

  it("counts Creator from Recraft V4.1 Pro and a 5-second Genjutsu clip, with a caption on each post", () => {
    expect(countsForCredits(3200)).toEqual({ images: 69, videos: 9 });
    expect(monthlyPlans.map((plan) => plan.accounts)).toEqual([
      ["1 Facebook Page", "1 Instagram", "1 Threads"],
      ["2 Facebook Pages", "2 Instagram", "2 Threads"],
      ["4 Facebook Pages", "4 Instagram", "4 Threads"],
      ["Unlimited Facebook Pages", "Unlimited Instagram", "Unlimited Threads"],
    ]);
    expect(monthlyPlans.find((plan) => plan.id === "creator")?.priceCents).toBe(3200);
    expect(monthlyPlans.find((plan) => plan.id === "agency")?.priceCents).toBe(33200);
    expect(topUpCards.map((pack) => pack.credits)).toEqual([100, 200, 500, 1000, 2000, 4000]);
    expect(topUpSliderPacks.map((pack) => pack.credits)).toEqual([
      5000, 7000, 9000, 11000, 13000, 15000, 17000, 19000, 21000, 23000, 25000, 100000,
    ]);
    expect(topUps.find((pack) => pack.id === "top-250")?.priceCents).toBe(13000);
    expect(topUps.find((pack) => pack.id === "top-1000")?.priceCents).toBe(51000);
    expect(maxPackDiscount).toBe(0.49);
  });

  it("prices a year at 35% off the same credits and still above model cost", () => {
    expect(yearlyDiscount).toBe(0.35);
    for (const plan of monthlyPlans) {
      const yearly = yearlyPriceCents(plan.credits);
      expect(yearly).toBe(priceCents(plan.credits, yearlyDiscount));
      expect(yearly).toBeLessThan(plan.priceCents);
      expect(keepsMargin(plan.credits, yearlyDiscount)).toBe(true);
      expect(yearly).toBeGreaterThan(providerCents(plan.credits));
    }
    expect(yearlyPriceCents(3200)).toBe(2080);
  });

  it("prices Ultra 5K, 10K, and 15K above model cost, with each step more expensive", () => {
    expect(ultraTiers.map((tier) => tier.credits)).toEqual([5000, 10000, 15000]);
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
