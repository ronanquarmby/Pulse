import { CAPTION_WORST_USD, PRICE_MARKUP } from "@pulse/creative";

import { imageCreditQuote } from "../lib/image-price";
import { creditsForProviderUsd, videoCreditQuote } from "../lib/video-price";

const imageQuote = imageCreditQuote({ modelId: "recraft-v4-1-pro", resolution: "", quality: "", batch: 1 });
const videoQuote = videoCreditQuote({
  modelId: "genjutsu",
  workflow: "Motion transfer",
  resolution: "720p",
  durationSeconds: null,
  durationRange: null,
  clipSeconds: 5,
});
const captionCredits = creditsForProviderUsd(CAPTION_WORST_USD);

if (imageQuote.status !== "ready" || videoQuote.status !== "ready") {
  throw new Error("Plan estimates need a listed image price and a listed video price.");
}

export const imageReference = {
  name: "Recraft V4.1 Pro",
  credits: imageQuote.credits,
} as const;

export const videoReference = {
  name: "Genjutsu",
  detail: "5-second motion transfer at 720p",
  credits: videoQuote.credits,
} as const;

export type PlanCounts = {
  images: number;
  videos: number;
};

export function countsForCredits(credits: number): PlanCounts {
  return {
    images: Math.floor(credits / (imageReference.credits + captionCredits)),
    videos: Math.floor(credits / (videoReference.credits + captionCredits)),
  };
}

/** Customer price in cents. One credit is one cent before a discount. */
export function priceCents(credits: number, discount: number) {
  return Math.round(credits * (1 - discount));
}

/**
 * Deepest safe published discount under 2× markup.
 * Sale must stay strictly above provider cost: discount &lt; 1 − 1 / PRICE_MARKUP.
 */
export const maxPackDiscount = 0.49;

/** Annual subscription discount. Still below the deepest one-time pack cut. */
export const yearlyDiscount = 0.35;

export function yearlyPriceCents(credits: number) {
  return priceCents(credits, yearlyDiscount);
}

/** Provider cost in cents for a credit balance. The markup is already inside each credit. */
export function providerCents(credits: number) {
  return credits / PRICE_MARKUP;
}

export function keepsMargin(credits: number, discount: number) {
  return priceCents(credits, discount) > providerCents(credits);
}

export type CreditPack = {
  id: string;
  name: string;
  credits: number;
  discount: number;
  priceCents: number;
  cadence: "month" | "once";
  tags: readonly string[];
  accounts: readonly string[] | null;
};

function offTag(discount: number) {
  return discount > 0 ? (`${Math.round(discount * 100)}% off` as const) : ("Face value" as const);
}

function pack(
  id: string,
  name: string,
  credits: number,
  discount: number,
  cadence: CreditPack["cadence"],
  tags: readonly string[],
  accounts: readonly string[] | null = null,
): CreditPack {
  if (discount > maxPackDiscount) {
    throw new Error(`Pack ${id} discount ${discount} is above the ${maxPackDiscount} ceiling.`);
  }
  if (!keepsMargin(credits, discount)) {
    throw new Error(`Pack ${id} sells at or under provider cost.`);
  }
  return { id, name, credits, discount, priceCents: priceCents(credits, discount), cadence, tags, accounts };
}

const included = ["Create", "Schedule", "Automatic posting", "Learn"] as const;

/**
 * Monthly plans. Credit balances are scaled for 2× markup so image/video counts
 * stay near the old 1.2× packages.
 */
export const monthlyPlans: readonly CreditPack[] = [
  pack("creator", "Creator", 3200, 0, "month", ["Entry", ...included], ["1 Facebook Page", "1 Instagram", "1 Threads"]),
  pack("studio", "Studio", 8200, 0, "month", included, ["2 Facebook Pages", "2 Instagram", "2 Threads"]),
  pack("house", "House", 16500, 0, "month", included, ["4 Facebook Pages", "4 Instagram", "4 Threads"]),
  pack("agency", "Agency", 33200, 0, "month", included, ["Unlimited Facebook Pages", "Unlimited Instagram", "Unlimited Threads"]),
];

/** Ultra credit steps. Each step is one cent per credit before the yearly discount. */
export const ultraTiers = [
  { id: "ultra-5k", label: "5K", credits: 5000, accounts: ["2 Facebook Pages", "2 Instagram", "2 Threads"] },
  { id: "ultra-10k", label: "10K", credits: 10000, accounts: ["4 Facebook Pages", "4 Instagram", "4 Threads"] },
  { id: "ultra-15k", label: "15K", credits: 15000, accounts: ["Unlimited Facebook Pages", "Unlimited Instagram", "Unlimited Threads"] },
] as const;

/** Fixed top-up cards. Discount ladder climbs toward maxPackDiscount. */
export const topUpCards: readonly CreditPack[] = [
  pack("top-1", "100", 100, 0, "once", [offTag(0), "One-time", ...included]),
  pack("top-2", "200", 200, 0.05, "once", [offTag(0.05), "One-time", ...included]),
  pack("top-5", "500", 500, 0.1, "once", [offTag(0.1), "One-time", ...included]),
  pack("top-10", "1,000", 1000, 0.15, "once", [offTag(0.15), "One-time", ...included]),
  pack("top-20", "2,000", 2000, 0.22, "once", [offTag(0.22), "One-time", ...included]),
  pack("top-40", "4,000", 4000, 0.28, "once", [offTag(0.28), "One-time", ...included]),
];

/** Slider packs from 5k through 25k, then 100k. Deepest published discount is 49%. */
export const topUpSliderPacks: readonly CreditPack[] = [
  pack("top-50", "5,000", 5000, 0.3, "once", [offTag(0.3), "One-time", ...included]),
  pack("top-70", "7,000", 7000, 0.32, "once", [offTag(0.32), "One-time", ...included]),
  pack("top-90", "9,000", 9000, 0.34, "once", [offTag(0.34), "One-time", ...included]),
  pack("top-110", "11,000", 11000, 0.36, "once", [offTag(0.36), "One-time", ...included]),
  pack("top-130", "13,000", 13000, 0.38, "once", [offTag(0.38), "One-time", ...included]),
  pack("top-150", "15,000", 15000, 0.4, "once", [offTag(0.4), "One-time", ...included]),
  pack("top-170", "17,000", 17000, 0.42, "once", [offTag(0.42), "One-time", ...included]),
  pack("top-190", "19,000", 19000, 0.44, "once", [offTag(0.44), "One-time", ...included]),
  pack("top-210", "21,000", 21000, 0.46, "once", [offTag(0.46), "One-time", ...included]),
  pack("top-230", "23,000", 23000, 0.47, "once", [offTag(0.47), "One-time", ...included]),
  pack("top-250", "25,000", 25000, 0.48, "once", [offTag(0.48), "Deepest discount", "One-time", ...included]),
  pack("top-1000", "100,000", 100000, maxPackDiscount, "once", [offTag(maxPackDiscount), "Deepest discount", "One-time", ...included]),
];

export const topUps: readonly CreditPack[] = [...topUpCards, ...topUpSliderPacks];

export const planIncluded =
  "Every plan includes content creation, scheduling, and automatic posting, plus learning from the brand rules. Automatic posting stays on unless the account turns it off in Settings.";

export function money(cents: number) {
  return `US$${(cents / 100).toFixed(2)}`;
}
