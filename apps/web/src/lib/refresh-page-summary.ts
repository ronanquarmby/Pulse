import "server-only";

import { parseEnv } from "@pulse/core";

import { apiError, databaseError, requireSession } from "@/lib/content-http";
import { readPageAccessToken } from "@/lib/page-token";
import { readPageSummaryPosts } from "@/lib/page-feed";
import { pageToneDecision, storedPageSummary, summarizePagePosts, summaryIsCurrent, type PageSummaryFacts } from "@/lib/page-summary";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServer } from "@/lib/supabase/server";

const kept = "No new post text. The saved summary was kept. A model was not called, and no credits were reserved.";
const saved = "The post text was saved. A model was not called, and no credits were reserved.";

export const summaryColumns =
  "organization_id, meta_page_id, newest_post_id, post_count, image_count, video_count, other_count, posts_per_week, topics, samples, views_note, tone, audience_ages, model_called, refreshed_at";

type SummaryRow = {
  organization_id: string;
  meta_page_id: string;
  newest_post_id: string | null;
  post_count: number;
  image_count: number | null;
  video_count: number | null;
  other_count: number | null;
  posts_per_week: number | string | null;
  topics: string[] | null;
  samples: unknown;
  views_note: string | null;
  tone: string | null;
  audience_ages: string[] | null;
  model_called: boolean;
  refreshed_at: string;
};

export async function refreshConnectedPageSummary() {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const owned = await ownedPage(session.supabase);
  if ("error" in owned) return owned.error;
  const member = await session.supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", owned.organizationId)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (member.error) return databaseError(member.error);
  if (member.data?.role !== "owner" && member.data?.role !== "editor") {
    return apiError("forbidden", "This action needs a higher role in the organization.");
  }

  const existing = await session.supabase.from("page_summaries").select(summaryColumns).eq("organization_id", owned.organizationId).maybeSingle();
  if (existing.error) return summaryUnavailable(existing.error);

  const token = await readPageAccessToken(owned.pageId);
  if (!token) return apiError("token_refused", "The Page token could not be read. Reconnect Facebook in Settings.");
  const feed = await readPageSummaryPosts(owned.metaPageId, token);
  if (feed.note) {
    return Response.json({ refreshed: false, modelCalled: false, message: feed.note, summary: existing.data ? publicSummary(existing.data) : null }, { status: 502 });
  }

  const facts = summarizePagePosts(feed.posts);
  const current = summaryIsCurrent(
    existing.data ? { newestPostId: existing.data.newest_post_id, metaPageId: existing.data.meta_page_id } : null,
    facts,
    owned.metaPageId,
  );
  const sameText = JSON.stringify(existing.data?.samples ?? []) === JSON.stringify(facts.samples);
  const sameViews = (existing.data?.views_note ?? null) === (feed.viewsNote ?? null);
  let billable = false;
  try {
    billable = parseEnv(process.env).enableBillableAi;
  } catch {
    billable = false;
  }
  const wallet = await session.supabase.from("credit_wallets").select("credit_balance").eq("organization_id", owned.organizationId).maybeSingle();
  const credits = typeof wallet.data?.credit_balance === "number" ? wallet.data.credit_balance : 0;
  const decision = pageToneDecision({ billable, changed: !current, credits });
  if (current && sameText && sameViews && existing.data) {
    return Response.json({ refreshed: false, modelCalled: false, message: kept, summary: publicSummary(existing.data) });
  }

  const stored = storedPageSummary(facts);
  const message = decision.callModel
    ? "The post counts were saved. A paid read is not available yet. A model was not called, and no credits were reserved."
    : saved;
  let admin;
  try {
    admin = createSupabaseAdmin();
  } catch {
    return apiError("unavailable", "The Page summary is not set up on the server yet.", 503);
  }
  const write = await admin.from("page_summaries").upsert(rowFrom(owned, facts, feed.viewsNote), { onConflict: "organization_id" }).select(summaryColumns).maybeSingle();
  if (write.error) return summaryUnavailable(write.error);
  if (!write.data) return apiError("unavailable", "The Page summary could not be saved.", 503);
  return Response.json({ refreshed: true, modelCalled: stored.modelCalled, message, summary: publicSummary(write.data) });
}

export async function ownedPage(supabase: Awaited<ReturnType<typeof createSupabaseServer>>) {
  const page = await supabase.from("facebook_pages").select("id, meta_page_id, brand_id").eq("connection_state", "connected").limit(1).maybeSingle();
  if (page.error) return { error: databaseError(page.error) };
  if (!page.data) return { error: apiError("not_found", "Connect a Facebook Page in Settings before a summary can be saved.", 404) };
  const brand = await supabase.from("brands").select("organization_id").eq("id", page.data.brand_id).maybeSingle();
  if (brand.error) return { error: databaseError(brand.error) };
  if (!brand.data) return { error: apiError("not_found", "That brand was not found.", 404) };
  return { pageId: page.data.id, metaPageId: page.data.meta_page_id, brandId: page.data.brand_id, organizationId: brand.data.organization_id };
}

function rowFrom(owned: { pageId: string; metaPageId: string; brandId: string; organizationId: string }, facts: PageSummaryFacts, viewsNote: string | null) {
  const stored = storedPageSummary(facts);
  return {
    organization_id: owned.organizationId,
    brand_id: owned.brandId,
    facebook_page_id: owned.pageId,
    meta_page_id: owned.metaPageId,
    newest_post_id: facts.newestPostId,
    newest_post_at: facts.newestPostAt,
    post_count: facts.postCount,
    image_count: facts.imageCount,
    video_count: facts.videoCount,
    other_count: facts.otherCount,
    posts_per_week: facts.postsPerWeek,
    topics: facts.topics,
    samples: facts.samples,
    views_note: viewsNote,
    tone: stored.tone,
    audience_ages: stored.audienceAges,
    model_called: stored.modelCalled,
    refreshed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function publicSummary(row: SummaryRow) {
  const pace = row.posts_per_week === null ? null : Number(row.posts_per_week);
  return {
    postCount: row.post_count,
    imageCount: row.image_count,
    videoCount: row.video_count,
    otherCount: row.other_count,
    postsPerWeek: pace !== null && Number.isFinite(pace) ? pace : null,
    topics: Array.isArray(row.topics) ? row.topics : [],
    samples: parseSamples(row.samples),
    viewsNote: row.views_note,
    tone: row.tone,
    audienceAges: Array.isArray(row.audience_ages) ? row.audience_ages : null,
    modelCalled: row.model_called === true,
    refreshedAt: row.refreshed_at,
  };
}

function parseSamples(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { text?: unknown; media?: unknown; views?: unknown; previewUrl?: unknown };
    const media = row.media === "image" || row.media === "video" || row.media === "other" ? row.media : null;
    return [{
      text: typeof row.text === "string" ? row.text : "",
      media,
      views: typeof row.views === "number" ? row.views : null,
      previewUrl: typeof row.previewUrl === "string" && row.previewUrl.startsWith("https://") && !/access_token|token=/i.test(row.previewUrl) ? row.previewUrl : null,
    }];
  });
}

function summaryUnavailable(error: { message: string }) {
  if (error.message.includes("page_summaries") || error.message.includes("schema cache")) {
    return apiError("unavailable", "Run the Page summary update in the database, then try again.", 503);
  }
  return databaseError(error);
}
