import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { brandRulesSchema } from "@pulse/db/content";

import { readPageAccessToken } from "./page-token";
import { readPageAudience } from "./page-feed";
import { refreshConnectedPageSummary } from "./refresh-page-summary";
import { pageCreateContext, postLabel, rankPosts, resultLine, type RankedPost } from "./page-summary";

export async function pageContextForBrand(supabase: SupabaseClient, brandId: string) {
  await refreshConnectedPageSummary().catch(() => null);
  const brand = await supabase.from("brands").select("organization_id, tone, content_rules").eq("id", brandId).maybeSingle();
  if (brand.error || !isRecord(brand.data) || typeof brand.data.organization_id !== "string") return "";
  const summary = await supabase
    .from("page_summaries")
    .select("topics, posts_per_week, image_count, video_count, samples")
    .eq("organization_id", brand.data.organization_id)
    .maybeSingle();
  if (summary.error || !isRecord(summary.data)) return "";
  const rules = brandRulesSchema.safeParse(brand.data.content_rules ?? {});
  return pageCreateContext({
    brandTone: typeof brand.data.tone === "string" ? brand.data.tone : "",
    voice: rules.success ? rules.data.voice : "",
    visualStyle: rules.success ? rules.data.visualStyle : "",
    places: await followerPlaces(supabase, brandId),
    topics: stringList(summary.data.topics),
    postsPerWeek: numberOrNull(summary.data.posts_per_week),
    imageCount: numberOrNull(summary.data.image_count),
    videoCount: numberOrNull(summary.data.video_count),
    lines: sampleLines(summary.data.samples),
    results: resultLines(summary.data.samples),
  });
}

export async function hasSavedPageSummary(supabase: SupabaseClient, organizationId: string) {
  const summary = await supabase.from("page_summaries").select("organization_id").eq("organization_id", organizationId).maybeSingle();
  return !summary.error && isRecord(summary.data);
}

export async function savedPageTopics(supabase: SupabaseClient, organizationId: string) {
  const summary = await supabase.from("page_summaries").select("topics").eq("organization_id", organizationId).maybeSingle();
  if (summary.error || !isRecord(summary.data)) return [];
  return stringList(summary.data.topics);
}

async function followerPlaces(supabase: SupabaseClient, brandId: string) {
  const page = await supabase.from("facebook_pages").select("id, meta_page_id").eq("brand_id", brandId).eq("connection_state", "connected").limit(1).maybeSingle();
  if (page.error || !isRecord(page.data) || typeof page.data.id !== "string" || typeof page.data.meta_page_id !== "string") return [];
  const token = await readPageAccessToken(page.data.id);
  if (!token) return [];
  try {
    const audience = await readPageAudience(page.data.meta_page_id, token);
    return [...audience.countries, ...audience.cities].slice(0, 4).map((group) => group.label);
  } catch {
    return [];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function resultLines(value: unknown) {
  if (!Array.isArray(value)) return [];
  const posts = value.flatMap((item): RankedPost[] => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const media = row.media === "image" || row.media === "video" || row.media === "other" ? row.media : null;
    return [{
      text: typeof row.text === "string" ? row.text : "",
      media,
      views: numberOrNull(row.views),
      previewUrl: typeof row.previewUrl === "string" ? row.previewUrl : null,
      reactions: numberOrNull(row.reactions),
      comments: numberOrNull(row.comments),
      shares: numberOrNull(row.shares),
    }];
  });
  return rankPosts(posts).slice(0, 4).map(resultLine).filter(Boolean);
}

function sampleLines(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { text?: unknown; media?: unknown };
    const media = row.media === "image" || row.media === "video" || row.media === "other" ? row.media : null;
    return [postLabel({ text: typeof row.text === "string" ? row.text : "", media })];
  });
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function numberOrNull(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
