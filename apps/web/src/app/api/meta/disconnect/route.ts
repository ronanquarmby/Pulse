import { metaConnectSchema } from "@pulse/db/meta";

import { apiError, requireSession } from "@/lib/content-http";
import { metaDatabaseError } from "@/lib/meta-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = metaConnectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Choose a brand before disconnecting Facebook.");
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  const { error } = await session.supabase.rpc("disconnect_meta_page", { p_brand_id: parsed.data.brandId });
  if (error) return metaDatabaseError(error);
  return Response.json({ disconnected: true });
}
