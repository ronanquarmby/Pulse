import { z } from "zod";

export const overlaySpecSchema = z.object({
  aspect: z.enum(["4:5", "1:1"]),
  title: z.string().max(80),
  footer: z.string().max(120),
  outline: z.boolean(),
  shadow: z.boolean(),
  margin: z.number().int().min(32).max(160),
  scale: z.number().min(1).max(2),
  offsetX: z.number().int().min(-400).max(400),
  offsetY: z.number().int().min(-400).max(400),
  format: z.enum(["png", "jpeg"]),
});

export const overlaySaveSchema = overlaySpecSchema.extend({
  rightsConfirmed: z.literal(true),
});

export const linkAssetSchema = z.object({
  postId: z.uuid(),
  expectedRevision: z.number().int().positive(),
});
