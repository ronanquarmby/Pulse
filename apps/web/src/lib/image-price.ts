import { creditsForProviderUsd } from "./video-price";

/**
 * List price in USD for one image. Batch count multiplies it.
 * Protective holds sit at or above the highest published figure for that model.
 * Marketing and Ads use the top of the token-priced image range, $0.7219.
 * Soul ID uses the published $2.50 training request.
 */
const flatRates: Record<string, number> = {
  "chatgpt-image": 0.084,
  "ideogram-4": 0.03,
  "recraft-v4-1": 0.035,
  "recraft-v4-1-pro": 0.21,
  "recraft-v4-1-utility": 0.035,
  "recraft-v4-1-utility-pro": 0.21,
  "z-image-turbo": 0.015,
  "soul-id": 2.5,
  "marketing-studio-image": 0.7219,
  "ads-studio": 0.7219,
};

const resolutionRates: Record<string, Record<string, number>> = {
  "soul-standard": { "720p": 0.0938, "1080p": 0.1875 },
  "soul-2": { "720p": 0.0032, "1080p": 0.0057 },
  // Above the $0.0032 start: 720p holds Soul 2's 1080p rate, and 1080p steps up by that same ratio.
  "soul-cinema": { "720p": 0.0057, "1080p": 0.0102 },
  "qwen-image-3": { "1k": 0.04, "2k": 0.075 },
};

export type ImageQuote = { status: "ready"; credits: number } | { status: "unlisted" };

function grokImageUsd(resolution: string, quality: string) {
  if (resolution === "1k" && quality === "low") return 0.04;
  if (resolution === "1k" && quality === "medium") return 0.06;
  if (resolution === "2k" && quality === "low") return 0.06;
  if (resolution === "2k" && quality === "medium") return 0.08;
  return null;
}

export function imageCreditQuote(input: {
  modelId: string;
  resolution: string;
  quality: string;
  batch: number;
}): ImageQuote {
  const batch = input.batch;
  if (!Number.isFinite(batch) || batch < 1) return { status: "unlisted" };
  const resolution = input.resolution.toLowerCase();
  const quality = input.quality.toLowerCase();
  let each: number | null = null;
  if (input.modelId === "grok-image-2") each = grokImageUsd(resolution, quality);
  else if (resolutionRates[input.modelId]) each = resolutionRates[input.modelId]?.[resolution] ?? null;
  else if (input.modelId in flatRates) each = flatRates[input.modelId] ?? null;
  if (each === null) return { status: "unlisted" };
  return { status: "ready", credits: creditsForProviderUsd(each * batch) };
}
