import { brandPatchSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ brandId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { brandId } = await context.params;
  const { data, error } = await session.supabase.from("brands").select("*").eq("id", brandId).maybeSingle();
  if (error) return databaseError(error);
  if (!data) return apiError("not_found", "That brand was not found.", 404);
  return Response.json({
    id: data.id,
    organizationId: data.organization_id,
    name: data.name,
    niche: data.niche ?? "",
    audienceDescription: data.audience_description ?? "",
    tone: data.tone ?? "",
    timezone: data.timezone,
    rules: data.content_rules,
    hashtags: data.default_hashtags ?? [],
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ brandId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { brandId } = await context.params;
  const parsed = brandPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Those brand details are not valid.");
  const body = parsed.data;
  const { data, error } = await session.supabase.rpc("update_brand", {
    p_brand_id: brandId,
    p_name: body.name,
    p_niche: body.niche,
    p_audience_description: body.audienceDescription,
    p_tone: body.tone,
    p_timezone: body.timezone,
    p_rules: body.rules,
    p_hashtags: body.hashtags,
  });
  if (error) return databaseError(error);
  return Response.json({ id: data });
}
