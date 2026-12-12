import { linkAssetSchema } from "@pulse/db/assets";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = linkAssetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That draft link is not valid.");
  const { assetId } = await context.params;
  const linked = await session.supabase.rpc("link_post_asset", {
    p_post_id: parsed.data.postId,
    p_asset_id: assetId,
    p_expected_revision: parsed.data.expectedRevision,
  });
  if (linked.error) return databaseError(linked.error);
  return Response.json(linked.data);
}
