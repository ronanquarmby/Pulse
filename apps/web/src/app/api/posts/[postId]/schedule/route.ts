import { scheduleSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";
import { utcFromZoned } from "@/lib/schedule-time";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const parsed = scheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That schedule is not valid.");
  const post = await session.supabase.from("posts").select("brand_id").eq("id", postId).maybeSingle();
  if (post.error || !post.data) return apiError("not_found", "That post was not found.");
  const brand = await session.supabase.from("brands").select("timezone").eq("id", post.data.brand_id).maybeSingle();
  const timezone = brand.data?.timezone;
  if (!timezone) return apiError("invalid_timezone", "This brand does not have a timezone.");
  const zoned = utcFromZoned(parsed.data.date, parsed.data.time, timezone);
  if (!zoned.ok && zoned.reason === "ambiguous") {
    return apiError("ambiguous_time", "That time happens twice when the clocks change. Pick a different minute.");
  }
  if (!zoned.ok && zoned.reason === "missing") {
    return apiError("missing_time", "That time does not exist when the clocks change. Pick a different minute.");
  }
  if (!zoned.ok) return apiError("invalid_timezone", "That date or time is not valid.");
  const { data, error } = await session.supabase.rpc("schedule_post", {
    p_post_id: postId,
    p_expected_revision: parsed.data.expectedRevision,
    p_due_at: zoned.utc,
    p_timezone: timezone,
  });
  if (error) return databaseError(error);
  return Response.json(data);
}
