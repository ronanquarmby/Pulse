import type { Metadata } from "next";

import { PageAnalytics } from "@/components/page-analytics";
import { AnalyticsScreen } from "@/components/analytics-screen";
import type { PageSummaryView } from "@/components/page-summary-card";
import { brandRulesSchema } from "@pulse/db/content";

import type { PagePostMedia } from "@/lib/page-summary";
import { readConnectedPageFeed } from "@/lib/page-feed";
import { refreshConnectedPageSummary } from "@/lib/refresh-page-summary";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Facebook Analytics",
  description: "Posts, engagement, and follower location from the connected Facebook Page. Facebook does not return age or gender.",
};

export default async function AnalyticsPage() {
  if (!isAuthConfigured(process.env)) return <AnalyticsScreen />;
  const feed = await readConnectedPageFeed();
  if (!feed) return <p className="pulse-prose">Connect a Facebook Page in Settings before analytics can load.</p>;
  const saved = await savedSummary();
  return <PageAnalytics brandAudience={saved.brandAudience} brandTone={saved.brandTone} databaseNote={saved.databaseNote} feed={feed} summary={saved.summary} />;
}

async function savedSummary(): Promise<{ summary: PageSummaryView | null; databaseNote: string; brandTone: string; brandAudience: string }> {
  const empty = { summary: null, databaseNote: "", brandTone: "", brandAudience: "" };
  const supabase = await createSupabaseServer();
  const page = await supabase.from("facebook_pages").select("brand_id, meta_page_id").eq("connection_state", "connected").limit(1).maybeSingle();
  if (!page.data) return empty;
  const brand = await supabase.from("brands").select("organization_id, tone, audience_description, content_rules").eq("id", page.data.brand_id).maybeSingle();
  if (!brand.data) return empty;
  const rules = brandRulesSchema.safeParse(brand.data.content_rules ?? {});
  const brandTone = typeof brand.data.tone === "string" ? brand.data.tone : "";
  const brandAudience = [
    typeof brand.data.audience_description === "string" ? brand.data.audience_description : "",
    rules.success ? rules.data.audienceAges : "",
    rules.success ? rules.data.markets : "",
  ].map((item) => item.trim()).filter(Boolean).join(" · ");
  const columns = "meta_page_id, post_count, image_count, video_count, other_count, posts_per_week, topics, samples, views_note, tone, audience_ages, model_called, refreshed_at";
  let row = await supabase.from("page_summaries").select(columns).eq("organization_id", brand.data.organization_id).maybeSingle();
  const missingPictures = Array.isArray(row.data?.samples) && row.data.samples.some((item) => !!item && typeof item === "object" && !("previewUrl" in item));
  if (!row.error && (!row.data || row.data.meta_page_id !== page.data.meta_page_id || missingPictures)) {
    await refreshConnectedPageSummary().catch(() => null);
    row = await supabase.from("page_summaries").select(columns).eq("organization_id", brand.data.organization_id).maybeSingle();
  }
  if (row.error) {
    const missing = row.error.message.includes("page_summaries") || row.error.message.includes("schema cache");
    return { ...empty, brandTone, brandAudience, databaseNote: missing ? "Run the Page summary update in the database, then try again." : "" };
  }
  if (!row.data || row.data.meta_page_id !== page.data.meta_page_id) return { ...empty, brandTone, brandAudience };
  const pace = row.data.posts_per_week === null ? null : Number(row.data.posts_per_week);
  return {
    summary: {
      postCount: row.data.post_count,
      imageCount: row.data.image_count,
      videoCount: row.data.video_count,
      otherCount: row.data.other_count,
      postsPerWeek: pace !== null && Number.isFinite(pace) ? pace : null,
      topics: Array.isArray(row.data.topics) ? row.data.topics : [],
      samples: parseSamples(row.data.samples),
      viewsNote: typeof row.data.views_note === "string" ? row.data.views_note : null,
      tone: row.data.tone,
      audienceAges: Array.isArray(row.data.audience_ages) ? row.data.audience_ages : null,
      modelCalled: row.data.model_called === true,
      refreshedAt: row.data.refreshed_at,
    },
    databaseNote: "",
    brandTone,
    brandAudience,
  };
}

function parseSamples(value: unknown): PageSummaryView["samples"] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { text?: unknown; media?: unknown; views?: unknown; previewUrl?: unknown };
    const media: PagePostMedia = row.media === "image" || row.media === "video" || row.media === "other" ? row.media : null;
    return [{
      text: typeof row.text === "string" ? row.text : "",
      media,
      views: typeof row.views === "number" ? row.views : null,
      previewUrl: typeof row.previewUrl === "string" && row.previewUrl.startsWith("https://") ? row.previewUrl : null,
    }];
  });
}
