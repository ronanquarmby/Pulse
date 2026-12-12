import { metaSelectSchema } from "@pulse/db/meta";

import { apiError } from "@/lib/content-http";
import { chooseMetaPage } from "@/lib/meta-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = metaSelectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Choose a Page before connecting it.");
  return chooseMetaPage(parsed.data);
}
