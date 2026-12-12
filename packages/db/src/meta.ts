import { z } from "zod";

export const metaConnectSchema = z.object({
  brandId: z.string().uuid(),
});

export const metaSelectSchema = z.object({
  brandId: z.string().uuid(),
  state: z.string().min(20).max(200),
  pageId: z.string().regex(/^[0-9]{5,32}$/),
});
