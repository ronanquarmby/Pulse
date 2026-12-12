import { z } from "zod";

export const generationKinds = ["caption", "image", "video"] as const;

export const generationSettingsSchema = z
  .object({
    workflow: z.string().trim().max(40).optional(),
    resolution: z.string().trim().max(12).optional(),
    quality: z.string().trim().max(12).optional(),
    aspect: z.string().trim().max(12).optional(),
    batch: z.number().int().min(1).max(16).optional(),
    durationSeconds: z.number().min(0).max(60).optional(),
    clipSeconds: z.number().min(0).max(120).optional(),
    audio: z.boolean().optional(),
    presetId: z.uuid().optional(),
    orientation: z.enum(["image", "video"]).optional(),
    planDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    planTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    pageContext: z.string().trim().max(500).optional(),
    media: z
      .array(
        z.object({
          role: z.enum(["image", "clip"]),
          key: z.string().trim().min(20).max(240),
        }),
      )
      .max(40)
      .optional(),
  })
  .strict();

export const generationRequestSchema = z.object({
  brandId: z.uuid(),
  kind: z.enum(generationKinds),
  prompt: z.string().trim().min(1).max(5000),
  requestKey: z.string().trim().min(8).max(80),
  modelId: z.string().trim().min(1).max(40).optional(),
  settings: generationSettingsSchema.optional(),
});

export type GenerationRequest = z.infer<typeof generationRequestSchema>;
