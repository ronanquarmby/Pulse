import { brandWriteSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { data, error } = await session.supabase.from("brands").select("*").order("created_at");
  if (error) return databaseError(error);
  return Response.json({
    brands: (data ?? []).map((row) => ({
      id: row.id,
      organizationId: row.organization_id,
      name: row.name,
      niche: row.niche ?? "",
      audienceDescription: row.audience_description ?? "",
      tone: row.tone ?? "",
      timezone: row.timezone,
      rules: row.content_rules,
      hashtags: row.default_hashtags ?? [],
    })),
  });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = brandWriteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Those brand details are not valid.");
  const body = parsed.data;
  const { data, error } = await session.supabase.rpc("create_brand", {
    p_organization_id: body.organizationId,
    p_name: body.name,
    p_niche: body.niche,
    p_audience_description: body.audienceDescription,
    p_tone: body.tone,
    p_timezone: body.timezone,
    p_rules: body.rules,
    p_hashtags: body.hashtags,
  });
  if (error) return databaseError(error);
  return Response.json({ id: data }, { status: 201 });
}
