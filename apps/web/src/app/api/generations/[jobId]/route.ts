import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ jobId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { jobId } = await context.params;
  const { data, error } = await session.supabase
    .from("generation_jobs")
    .select("id, status, kind, prompt, result_text, result_url, post_id, error, attempt_count, estimated_cost_usd, actual_cost_usd, origin")
    .eq("id", jobId)
    .maybeSingle();
  if (error) return databaseError(error);
  if (!data) return apiError("not_found", "That record was not found.", 404);
  return Response.json(data);
}
