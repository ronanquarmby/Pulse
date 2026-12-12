import { plannerSlotSchema } from "@pulse/db/content";

import { apiError, requireSession } from "@/lib/content-http";
import { captionWithHashtags } from "@/lib/planner-slot";
import { utcFromZoned } from "@/lib/schedule-time";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const parsed = plannerSlotSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That time is not valid.");

  const post = await session.supabase
    .from("posts")
    .select("id, brand_id, caption, state, revision")
    .eq("id", postId)
    .maybeSingle();
  if (post.error || !post.data) return apiError("not_found", "That record was not found.");
  if (post.data.state !== "draft" && post.data.state !== "review") {
    return apiError("not_approved", "A person approves this post before it can be scheduled or published.");
  }

  const brand = await session.supabase
    .from("brands")
    .select("organization_id, timezone, content_rules, default_hashtags")
    .eq("id", post.data.brand_id)
    .maybeSingle();
  if (brand.error || !brand.data) return apiError("not_found", "That record was not found.");
  const member = await session.supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", brand.data.organization_id)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (member.data?.role !== "owner" && member.data?.role !== "editor") {
    return apiError("forbidden", "This action needs a higher role in the organization.");
  }

  const timezone = brand.data.timezone || "Africa/Johannesburg";
  const zoned = utcFromZoned(parsed.data.date, parsed.data.time, timezone);
  if (!zoned.ok) return apiError(zoned.reason === "ambiguous" ? "ambiguous_time" : zoned.reason === "missing" ? "missing_time" : "validation", zoned.reason === "ambiguous" ? "That time happens twice when the clocks change. Pick a different minute." : zoned.reason === "missing" ? "That time does not exist when the clocks change. Pick a different minute." : "That time is not valid.");
  if (new Date(zoned.utc).getTime() <= Date.now() + 60_000) {
    return apiError("due_in_past", "Pick a time at least a minute from now.");
  }

  const rules = brand.data.content_rules as { hashtags?: unknown; captionLimit?: unknown } | null;
  const fromRules = Array.isArray(rules?.hashtags) ? rules.hashtags.filter((tag): tag is string => typeof tag === "string") : [];
  const fromColumn = Array.isArray(brand.data.default_hashtags)
    ? brand.data.default_hashtags.filter((tag): tag is string => typeof tag === "string")
    : [];
  const limit = typeof rules?.captionLimit === "number" ? rules.captionLimit : 120;
  const caption = captionWithHashtags(post.data.caption, fromRules.length > 0 ? fromRules : fromColumn, limit);

  let admin: ReturnType<typeof createSupabaseAdmin>;
  try {
    admin = createSupabaseAdmin();
  } catch {
    return apiError("unavailable", "Sign-in is not enabled.", 503);
  }
  const saved = await admin
    .from("posts")
    .update({
      caption,
      scheduled_for: zoned.utc,
      schedule_timezone: timezone,
    })
    .eq("id", post.data.id)
    .eq("brand_id", post.data.brand_id)
    .in("state", ["draft", "review"])
    .select("id");
  if (saved.error || !saved.data?.length) {
    return apiError("not_approved", "A person approves this post before it can be scheduled or published.");
  }
  return Response.json({ id: post.data.id, scheduledFor: zoned.utc, state: post.data.state });
}
