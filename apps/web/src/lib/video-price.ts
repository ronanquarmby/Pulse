import { PRICE_MARKUP } from "@pulse/creative";

import { workflowSlug } from "./studio-controls";

/**
 * List rates from the public model pages. A missing combination stays unpriced.
 * Output video is rate × chosen length. Source video is rate × the clip length,
 * rounded the way that page bills it. Sound is used only where the page lists it.
 */
type OutputRate = {
  perSecond?: Record<string, number>;
  /** When set, only these whole-second lengths have a published rate. */
  seconds?: readonly number[];
  /** Per-second rate when the page prices one length differently from another. */
  perSecondAt?: Record<number, Record<string, number>>;
  audio?: Record<string, { on: number; off: number }>;
};

type SourceRate = {
  perSecond: Record<string, number>;
  round: "up" | "nearest";
};

const ltxFast: OutputRate = {
  seconds: [6, 8, 10],
  perSecondAt: {
    6: { "720p": 0.09, "1080p": 0.13, "2k": 0.19 },
    8: { "4k": 0.3 },
    10: { "4k": 0.3 },
  },
};

const ltxPro: OutputRate = {
  seconds: [6, 8, 10],
  perSecondAt: {
    6: { "720p": 0.12 },
    8: { "1080p": 0.17 },
    10: { "1080p": 0.17 },
  },
};

const minimaxHighspeed: OutputRate = { perSecond: { "480p": 0.04, "768p": 0.06 } };
const minimaxLite: OutputRate = { perSecond: { "480p": 0.025, "768p": 0.04 } };

const outputRates: Record<string, OutputRate> = {
  // Published ceiling, $0.4623/s, which matches a 1280×720 frame. Both tiers use it so a smaller frame cannot undercharge.
  "cinema-studio-4:text-to-video": { perSecond: { "480p": 0.4623, "720p": 0.4623 } },
  "seedance-2:text-to-video": { perSecond: { "480p": 0.0804, "720p": 0.1735, "1080p": 0.4293, "4k": 0.8907 } },
  "seedance-2:image-to-video": { perSecond: { "480p": 0.0804, "720p": 0.1735, "1080p": 0.4293, "4k": 0.8907 } },
  "seedance-2-5:text-to-video": { perSecond: { "480p": 0.1177, "720p": 0.2647, "1080p": 0.6518 } },
  "seedance-2-5:image-to-video": { perSecond: { "480p": 0.1177, "720p": 0.2647, "1080p": 0.6518 } },
  "wan-2-6:text-to-video": { perSecond: { "720p": 0.0752, "1080p": 0.1129 }, seconds: [5, 10, 15] },
  "wan-2-6:image-to-video": { perSecond: { "480p": 0.0752, "720p": 0.0752, "1080p": 0.1129 }, seconds: [5, 10, 15] },
  "wan-2-7:text-to-video": { perSecond: { "720p": 0.075, "1080p": 0.1125 } },
  "wan-2-7:image-to-video": { perSecond: { "720p": 0.075, "1080p": 0.1125 } },
  "wan-3:text-to-video": { perSecond: { "480p": 0.0375, "720p": 0.075, "1080p": 0.15 } },
  "wan-3:image-to-video": { perSecond: { "480p": 0.0375, "720p": 0.075, "1080p": 0.15 } },
  "wan-3-prime:text-to-video": { perSecond: { "480p": 0.051, "720p": 0.105, "1080p": 0.21 } },
  "wan-3-prime:image-to-video": { perSecond: { "480p": 0.051, "720p": 0.105, "1080p": 0.21 } },
  "kling-2-5-turbo:text-to-video": { perSecond: { "720p": 0.0315 }, seconds: [5, 10] },
  "kling-2-5-turbo:image-to-video": { perSecond: { "720p": 0.0315 }, seconds: [5, 10] },
  "kling-2-6:text-to-video": { seconds: [5, 10], audio: { "1080p": { off: 0.0666, on: 0.1332 } } },
  "kling-2-6:image-to-video": { seconds: [5, 10], audio: { "1080p": { off: 0.0666, on: 0.1332 } } },
  "kling-3:text-to-video": {
    audio: {
      "720p": { off: 0.0714, on: 0.1071 },
      "1080p": { off: 0.0962, on: 0.1443 },
      "4k": { off: 0.3151, on: 0.3151 },
    },
  },
  "kling-3:image-to-video": {
    audio: {
      "720p": { off: 0.0714, on: 0.1071 },
      "1080p": { off: 0.0962, on: 0.1443 },
      "4k": { off: 0.3151, on: 0.3151 },
    },
  },
  "kling-o3:image-to-video": {
    audio: {
      "720p": { off: 0.0683, on: 0.0911 },
      "1080p": { off: 0.086, on: 0.1075 },
    },
  },
  "kling-omni:image-to-video": { perSecond: { "720p": 0.0632, "1080p": 0.0837 }, seconds: [5, 10] },
  "pixverse-v6:text-to-video": {
    audio: {
      "360p": { off: 0.025, on: 0.035 },
      "540p": { off: 0.035, on: 0.045 },
      "720p": { off: 0.045, on: 0.06 },
      "1080p": { off: 0.09, on: 0.115 },
    },
  },
  "pixverse-v6:image-to-video": {
    audio: {
      "360p": { off: 0.025, on: 0.035 },
      "540p": { off: 0.035, on: 0.045 },
      "720p": { off: 0.045, on: 0.06 },
      "1080p": { off: 0.09, on: 0.115 },
    },
  },
  "grok-video-1-5:text-to-video": { perSecond: { "480p": 0.08, "720p": 0.14, "1080p": 0.25 } },
  "grok-video-1-5:image-to-video": { perSecond: { "480p": 0.08, "720p": 0.14, "1080p": 0.25 } },
  "happy-horse-1:text-to-video": { perSecond: { "1080p": 0.28 }, seconds: [3, 15] },
  "happy-horse-1:image-to-video": { perSecond: { "1080p": 0.28 }, seconds: [3, 15] },
  "happy-horse-1-1:text-to-video": { perSecond: { "1080p": 0.18 }, seconds: [3, 15] },
  "happy-horse-1-1:image-to-video": { perSecond: { "1080p": 0.18 }, seconds: [3, 15] },
  "hailuo-2-3:text-to-video": { perSecondAt: { 6: { "768p": 0.0467 }, 10: { "768p": 0.056 } } },
  "hailuo-2-3:image-to-video": { perSecondAt: { 6: { "768p": 0.0467 }, 10: { "768p": 0.056 } } },
  "ltx-2-5:text-to-video:fast": ltxFast,
  "ltx-2-5:image-to-video:fast": ltxFast,
  "ltx-2-5:text-to-video:pro": ltxPro,
  "ltx-2-5:image-to-video:pro": ltxPro,
  "minimax-h3:text-to-video:highspeed": minimaxHighspeed,
  "minimax-h3:image-to-video:highspeed": minimaxHighspeed,
  "minimax-h3:text-to-video:lite": minimaxLite,
  "minimax-h3:image-to-video:lite": minimaxLite,
};

const sourceRates: Record<string, SourceRate> = {
  "genjutsu:motion-transfer": { perSecond: { "480p": 0.154, "720p": 0.3446, "1080p": 0.8346 }, round: "up" },
  "genjutsu:object-swap": { perSecond: { "480p": 0.154, "720p": 0.3446, "1080p": 0.8346 }, round: "up" },
  "genjutsu:restyle": { perSecond: { "480p": 0.318, "720p": 0.681, "1080p": 1.632 }, round: "up" },
  // Standard and Pro both hold this 1080p ceiling. The public page does not publish a cheaper Standard rate.
  "kling-2-6-motion-control:motion-control": { perSecond: { "1080p": 0.0779 }, round: "nearest" },
  "kling-3-motion-control:motion-control": { perSecond: { "1080p": 0.1189 }, round: "nearest" },
};

export type VideoQuote =
  | { status: "ready"; credits: number }
  | { status: "needs-length" }
  | { status: "needs-clip" }
  | { status: "unlisted" };

export function creditsForProviderUsd(providerUsd: number) {
  const cents = providerUsd * PRICE_MARKUP * 100;
  return Math.max(1, Math.ceil(Number(cents.toFixed(6))));
}

function outputRate(rate: OutputRate, resolution: string, seconds: number, audio: boolean) {
  const sound = rate.audio?.[resolution];
  if (sound) return audio ? sound.on : sound.off;
  const timed = rate.perSecondAt?.[seconds];
  if (timed) return timed[resolution];
  return rate.perSecond?.[resolution];
}

export function videoCreditQuote(input: {
  modelId: string;
  workflow: string;
  resolution: string;
  durationSeconds: number | null;
  durationRange: { min: number; max: number } | null;
  clipSeconds: number | null;
  audio?: boolean;
  quality?: string;
}): VideoQuote {
  const slug = workflowSlug(input.workflow);
  const mode = input.quality?.trim().toLowerCase() ?? "";
  const modeKey = mode ? `${input.modelId}:${slug}:${mode}` : "";
  const key = modeKey && (outputRates[modeKey] || sourceRates[modeKey]) ? modeKey : `${input.modelId}:${slug}`;
  const resolution = input.resolution.toLowerCase();
  const output = outputRates[key];
  if (output) {
    const seconds = input.durationSeconds;
    const range = input.durationRange;
    if (seconds === null || range === null || !Number.isFinite(seconds) || seconds < range.min || seconds > range.max) {
      return { status: "needs-length" };
    }
    if (output.seconds && !output.seconds.some((item) => item === seconds)) return { status: "unlisted" };
    const rate = outputRate(output, resolution, seconds, input.audio ?? true);
    if (rate === undefined) return { status: "unlisted" };
    return { status: "ready", credits: creditsForProviderUsd(rate * seconds) };
  }
  const source = sourceRates[key];
  if (source) {
    const rate = source.perSecond[resolution];
    if (rate === undefined) return { status: "unlisted" };
    const clip = input.clipSeconds;
    if (clip === null || !Number.isFinite(clip) || clip <= 0) return { status: "needs-clip" };
    const billed = source.round === "up" ? Math.ceil(clip) : Math.round(clip);
    if (billed <= 0) return { status: "needs-clip" };
    return { status: "ready", credits: creditsForProviderUsd(rate * billed) };
  }
  return { status: "unlisted" };
}
