import { describe, expect, it } from "vitest";

import { countsForCredits, keepsMargin, monthlyPlans, priceCents, providerCents, topUps } from "./plans";

describe("plan prices", () => {
  it("keeps a margin on every monthly plan and discounted top-up", () => {
    for (const pack of [...monthlyPlans, ...topUps]) {
      expect(keepsMargin(pack.credits, pack.discount)).toBe(true);
      expect(pack.priceCents).toBe(priceCents(pack.credits, pack.discount));
      expect(pack.priceCents).toBeGreaterThan(providerCents(pack.credits));
      const counts = countsForCredits(pack.credits);
      expect(counts.images).toBeGreaterThan(0);
      expect(counts.videos).toBeGreaterThan(0);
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
    expect(topUps.map((pack) => pack.credits)).toEqual([1000, 2500, 5000, 10000, 25000]);
    expect(topUps.find((pack) => pack.id === "top-250")?.priceCents).toBe(21250);
  });
});
