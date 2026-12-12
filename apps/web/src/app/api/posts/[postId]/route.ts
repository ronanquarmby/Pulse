import { postPatchSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const post = await session.supabase.from("posts").select("*").eq("id", postId).maybeSingle();
  if (post.error) return databaseError(post.error);
  if (!post.data) return apiError("not_found", "That post was not found.", 404);
  const revisions = await session.supabase
    .from("post_revisions")
    .select("revision, caption, asset_id, created_at")
    .eq("post_id", postId)
    .order("revision");
  if (revisions.error) return databaseError(revisions.error);
  return Response.json({
    id: post.data.id,
    brandId: post.data.brand_id,
    assetId: post.data.asset_id,
    caption: post.data.caption,
    state: post.data.state,
    revision: post.data.revision,
    approvedAt: post.data.approved_at,
    revisions: revisions.data ?? [],
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const parsed = postPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That revision is not valid.");
  const body = parsed.data;
  const { data, error } = await session.supabase.rpc("update_post", {
    p_post_id: postId,
    p_caption: body.caption,
    p_asset_id: body.assetId,
    p_expected_revision: body.expectedRevision,
  });
  if (error) return databaseError(error);
  return Response.json(data);
}
