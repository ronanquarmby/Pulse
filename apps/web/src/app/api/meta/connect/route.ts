import { metaConnectSchema } from "@pulse/db/meta";

import { apiError } from "@/lib/content-http";
import { startMetaConnect } from "@/lib/meta-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = metaConnectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Choose a brand before connecting Facebook.");
  return startMetaConnect(parsed.data.brandId);
}
