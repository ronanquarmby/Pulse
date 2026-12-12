import { ideaWriteSchema, mockIdeaSuggestions } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";
import { savedPageTopics } from "@/lib/page-context";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const brandId = new URL(request.url).searchParams.get("brandId");
  if (!brandId) return apiError("validation", "Choose a brand.");
  const brand = await session.supabase.from("brands").select("niche, audience_description, organization_id").eq("id", brandId).maybeSingle();
  if (brand.error) return databaseError(brand.error);
  if (!brand.data) return apiError("not_found", "That brand was not found.", 404);
  const pageTopics = await savedPageTopics(session.supabase, brand.data.organization_id);
  const ideas = await session.supabase.from("content_ideas").select("*").eq("brand_id", brandId).order("created_at");
  if (ideas.error) return databaseError(ideas.error);
  return Response.json({
    ideas: (ideas.data ?? []).map((row) => ({
      id: row.id,
      brandId: row.brand_id,
      topic: row.topic,
      angle: row.angle ?? "",
      audienceHook: row.audience_hook ?? "",
      source: "saved" as const,
    })),
    suggestions: mockIdeaSuggestions({
      niche: brand.data.niche ?? "",
      audienceDescription: brand.data.audience_description ?? "",
      pageTopics,
    }),
  });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = ideaWriteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That idea is not valid.");
  const body = parsed.data;
  const { data, error } = await session.supabase.rpc("create_idea", {
    p_brand_id: body.brandId,
    p_topic: body.topic,
    p_angle: body.angle,
    p_audience_hook: body.audienceHook,
  });
  if (error) return databaseError(error);
  return Response.json({ id: data }, { status: 201 });
}
