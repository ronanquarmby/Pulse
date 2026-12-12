import { cancelScheduleSchema } from "@pulse/db/content";

import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const parsed = cancelScheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That cancellation is not valid.");
  const { data, error } = await session.supabase.rpc("cancel_schedule", {
    p_post_id: postId,
    p_expected_revision: parsed.data.expectedRevision,
  });
  if (error) return databaseError(error);
  return Response.json(data);
}
