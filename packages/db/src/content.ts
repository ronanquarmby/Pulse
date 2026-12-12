import { z } from "zod";

export const aspectRatios = ["4:5", "1:1"] as const;
export const audienceRegions = ["US", "other"] as const;

const timezonePattern = /^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+)?$/;

export const brandRulesSchema = z.object({
  captionLimit: z.number().int().min(20).max(2200).default(120),
  forbiddenWords: z.array(z.string().trim().min(1).max(40)).max(40).default([]),
  aspectRatio: z.enum(aspectRatios).default("4:5"),
  overlayTemplate: z.string().trim().min(1).max(40).default("clean"),
  overlayMargins: z
    .object({
      top: z.number().int().min(0).max(400),
      right: z.number().int().min(0).max(400),
      bottom: z.number().int().min(0).max(400),
      left: z.number().int().min(0).max(400),
    })
    .default({ top: 48, right: 48, bottom: 64, left: 48 }),
  audienceRegion: z.enum(audienceRegions).default("US"),
  automaticPosting: z.boolean().default(true),
  offer: z.string().trim().max(600).default(""),
  voice: z.string().trim().max(600).default(""),
  audienceAges: z.string().trim().max(240).default(""),
  markets: z.string().trim().max(300).default(""),
  languages: z.string().trim().max(240).default(""),
  visualStyle: z.string().trim().max(600).default(""),
  avoidVisuals: z.string().trim().max(400).default(""),
  postingWindows: z.string().trim().max(240).default(""),
  colors: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).max(6).default([]),
  hashtagMax: z.number().int().min(1).max(3).default(3),
});

export type BrandRules = z.infer<typeof brandRulesSchema>;

export const brandWriteSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(1).max(120),
  niche: z.string().trim().max(160).default(""),
  audienceDescription: z.string().trim().max(800).default(""),
  tone: z.string().trim().max(200).default(""),
  timezone: z.string().regex(timezonePattern),
  rules: brandRulesSchema,
  hashtags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

export const brandPatchSchema = brandWriteSchema.omit({ organizationId: true });

export const ideaWriteSchema = z.object({
  brandId: z.uuid(),
  topic: z.string().trim().min(2).max(160),
  angle: z.string().trim().max(240).default(""),
  audienceHook: z.string().trim().max(240).default(""),
});

export const postWriteSchema = z.object({
  brandId: z.uuid(),
  assetId: z.uuid().nullable().default(null),
  ideaId: z.uuid().nullable().default(null),
  caption: z.string().max(2200).default(""),
});

export const postPatchSchema = z.object({
  caption: z.string().max(2200),
  assetId: z.uuid().nullable(),
  expectedRevision: z.number().int().positive(),
});

export const approveSchema = z.object({
  expectedRevision: z.number().int().positive(),
});

export const publishOnceSchema = z.object({
  expectedRevision: z.number().int().positive(),
  confirm: z.literal("publish-once"),
});

export const plannerSlotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export const scheduleSchema = z.object({
  expectedRevision: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export const cancelScheduleSchema = z.object({
  expectedRevision: z.number().int().positive(),
});

export function captionRuleError(caption: string, rules: BrandRules) {
  if (caption.length > rules.captionLimit) return "caption_too_long" as const;
  const lowered = caption.toLowerCase();
  const hit = rules.forbiddenWords.find((word) => word.trim() && lowered.includes(word.trim().toLowerCase()));
  if (hit) return "forbidden_words" as const;
  return null;
}

export function aspectMatches(ratio: BrandRules["aspectRatio"], width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || height === 0) return false;
  const actual = width / height;
  const target = ratio === "1:1" ? 1 : 0.8;
  return Math.abs(actual - target) <= 0.02;
}

export function previewCaption(caption: string, rules: BrandRules) {
  const error = captionRuleError(caption, rules);
  const clipped = caption.length > rules.captionLimit ? `${caption.slice(0, rules.captionLimit)}…` : caption;
  return { text: clipped, error };
}

export function mockIdeaSuggestions(brand: { niche: string; audienceDescription: string; pageTopics?: string[] }) {
  const niche = brand.niche.trim() || "the product";
  const audience = brand.audienceDescription.trim() || "the reader";
  const pageTopic = brand.pageTopics?.map((topic) => topic.trim()).find(Boolean);
  return [
    {
      topic: pageTopic ? `A post about ${pageTopic}` : `One useful ${niche} detail`,
      angle: pageTopic ? "Use the saved Page summary with the brand rules." : "Teach a single concrete step.",
      audienceHook: audience,
      source: "mock" as const,
      label: "Mock suggestion. No model was called.",
    },
    {
      topic: `A question ${audience} already asks`,
      angle: "Answer it in the caption before the image.",
      audienceHook: audience,
      source: "mock" as const,
      label: "Mock suggestion. No model was called.",
    },
  ];
}
