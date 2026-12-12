import { mediaKeyBelongsToBrand } from "@pulse/creative/generation-media";
import { generationRequestSchema } from "@pulse/db/generation";

import { apiError, databaseError, requireSession } from "@/lib/content-http";
import { quoteGeneration } from "@/lib/generation-quote";
import { findModel } from "@/lib/models";
import { pageContextForBrand } from "@/lib/page-context";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const brandId = new URL(request.url).searchParams.get("brandId");
  if (!brandId) return apiError("validation", "Choose a brand.");
  const { data, error } = await session.supabase
    .from("generation_jobs")
    .select("id, status, kind, prompt, result_text, result_url, post_id, error, attempt_count, estimated_cost_usd, actual_cost_usd, origin")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) return databaseError(error);
  return Response.json({ jobs: data ?? [] });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = generationRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That generation request is not valid.");
  const body = parsed.data;
  const model = findModel(body.modelId);
  if (body.modelId && !model) return apiError("validation", "Choose a model.");
  if (model && body.kind === "image" && model.kind === "video") {
    return apiError("validation", "That model creates video. Open the video studio.");
  }
  if (model && body.kind === "video" && model.kind !== "video") {
    return apiError("validation", "That model does not create video.");
  }
  const media = body.settings?.media ?? [];
  if (media.length > 0 && !body.modelId) return apiError("validation", "Choose a model before a file can be attached.");
  if (media.length > 0) {
    const brand = await session.supabase.from("brands").select("organization_id").eq("id", body.brandId).maybeSingle();
    if (brand.error) return databaseError(brand.error);
    const organizationId = brand.data?.organization_id;
    if (!organizationId) return apiError("not_found", "That brand was not found.");
    const owned = media.every((item) => mediaKeyBelongsToBrand(item.key, organizationId, body.brandId));
    if (!owned) return apiError("forbidden", "That file does not belong to this brand.");
  }
  const pageContext = await pageContextForBrand(session.supabase, body.brandId);
  const settings = { ...(body.settings ?? {}) };
  delete settings.pageContext;
  if (pageContext) settings.pageContext = pageContext;
  if (model && body.modelId) {
    const quote = quoteGeneration(body.modelId, body.settings);
    if (quote.status === "needs-length") return apiError("validation", "Set a length before this can be priced.");
    if (quote.status === "needs-clip") return apiError("validation", "Add a clip before this can be priced.");
    if (quote.status !== "ready") return apiError("cost_not_listed", "That combination does not have a listed price.");
    const user = await session.supabase.auth.getUser();
    if (!user.data.user) return apiError("unauthorized", "Sign in required.");
    let admin;
    try {
      admin = createSupabaseAdmin();
    } catch {
      return apiError("unavailable", "Credit reservation is not set up on the server yet.", 503);
    }
    const { data, error } = await admin.rpc("enqueue_priced_generation", {
      p_actor: user.data.user.id,
      p_brand_id: body.brandId,
      p_kind: body.kind,
      p_prompt: body.prompt,
      p_request_key: body.requestKey,
      p_model: body.modelId,
      p_settings: settings,
      p_credits: quote.credits,
    });
    if (error) {
      if (error.message.includes("enqueue_priced_generation") || error.message.includes("schema cache")) {
        return apiError("unavailable", "Run the credit reservation update in the database, then try again.", 503);
      }
      return databaseError(error);
    }
    return Response.json(data, { status: 201 });
  }
  if (body.kind === "video") return apiError("validation", "Choose a video model.");
  const { data, error } = await session.supabase.rpc("enqueue_generation", {
    p_brand_id: body.brandId,
    p_kind: body.kind,
    p_prompt: body.prompt,
    p_request_key: body.requestKey,
  });
  if (error) return databaseError(error);
  return Response.json(data, { status: 201 });
}
