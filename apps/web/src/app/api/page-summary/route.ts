import { apiError, databaseError, requireSession } from "@/lib/content-http";
import { ownedPage, publicSummary, refreshConnectedPageSummary, summaryColumns } from "@/lib/refresh-page-summary";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const owned = await ownedPage(session.supabase);
  if ("error" in owned) return owned.error;
  const row = await session.supabase.from("page_summaries").select(summaryColumns).eq("organization_id", owned.organizationId).maybeSingle();
  if (row.error) return summaryUnavailable(row.error);
  return Response.json({ summary: row.data ? publicSummary(row.data) : null });
}

export async function POST() {
  return refreshConnectedPageSummary();
}

function summaryUnavailable(error: { message: string }) {
  if (error.message.includes("page_summaries") || error.message.includes("schema cache")) {
    return apiError("unavailable", "Run the Page summary update in the database, then try again.", 503);
  }
  return databaseError(error);
}
