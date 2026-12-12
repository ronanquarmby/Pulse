import { postWriteSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

function present(row: {
  id: string;
  brand_id: string;
  asset_id: string | null;
  caption: string;
  state: string;
  revision: number;
}) {
  return {
    id: row.id,
    brandId: row.brand_id,
    assetId: row.asset_id,
    caption: row.caption,
    state: row.state,
    revision: row.revision,
  };
}

export async function GET(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const brandId = new URL(request.url).searchParams.get("brandId");
  if (!brandId) return apiError("validation", "Choose a brand.");
  const { data, error } = await session.supabase.from("posts").select("*").eq("brand_id", brandId).order("created_at");
  if (error) return databaseError(error);
  return Response.json({ posts: (data ?? []).map(present) });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = postWriteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That draft is not valid.");
  const body = parsed.data;
  const { data, error } = await session.supabase.rpc("create_post", {
    p_brand_id: body.brandId,
    p_asset_id: body.assetId,
    p_caption: body.caption,
    p_idea_id: body.ideaId,
  });
  if (error) return databaseError(error);
  return Response.json(data, { status: 201 });
}
