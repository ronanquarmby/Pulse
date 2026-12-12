import "server-only";

import { ageGenderLabel, audienceGroupsFromInsights, countryLabel, httpsMediaUrl, insightMetricMissing, insightsPermissionMissing, mediaFromAttachment, pageBlueVerified, pagePictureUrl, postLabel, postWords, previewFromPost, reactionTotalFromInsights, viewCountFromInsights, type AudienceGroup, type PageAudience, type PagePostMedia, type SummarySourcePost } from "./page-summary";
import { createSupabaseServer } from "./supabase/server";
import { readPageAccessToken } from "./page-token";

export type PagePost = {
  id: string;
  message: string;
  createdAt: string;
  permalink: string | null;
  media: PagePostMedia;
  previewUrl: string | null;
  videoUrl: string | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
  views: number | null;
};

export type PageFeed = {
  pageName: string;
  pictureUrl: string | null;
  verified: boolean;
  about: string | null;
  category: string | null;
  followers: number | null;
  reach: number | null;
  views: number | null;
  audience: PageAudience;
  posts: PagePost[];
  asOf: string;
  note: string | null;
};

const version = process.env.META_GRAPH_VERSION?.trim() || "v27.0";

export async function readConnectedPageFeed(): Promise<PageFeed | null> {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const page = await supabase
    .from("facebook_pages")
    .select("id, name, meta_page_id")
    .eq("connection_state", "connected")
    .limit(1)
    .maybeSingle();
  if (!page.data) return null;
  const token = await readPageAccessToken(page.data.id);
  if (!token) {
    return emptyFeed(page.data.name, "The Page token could not be read. Reconnect Facebook in Settings.");
  }
  const info = await readPageInfo(page.data.meta_page_id, token);
  const pageInsights = await graphGet(`https://graph.facebook.com/${version}/${page.data.meta_page_id}/insights?metric=page_media_view,page_total_media_view_unique&period=days_28`, token);
  const posts = await readPosts(page.data.meta_page_id, token);
  const infoBody = info.body as {
    name?: string;
    about?: string;
    category?: string;
    followers_count?: number;
    verification_status?: string;
    picture?: unknown;
    error?: { message?: string };
  };
  const postBody = posts.body as {
    data?: Array<{
      id?: string;
      message?: string;
      created_time?: string;
      permalink_url?: string;
      story?: string;
      full_picture?: string;
      shares?: { count?: number };
      reactions?: { summary?: { total_count?: number } };
      comments?: { summary?: { total_count?: number } };
      attachments?: { data?: Array<GraphAttachment> };
    }>;
    error?: { message?: string };
  };
  const listed = (postBody.data ?? []).flatMap((post) => {
    if (!post.id) return [];
    const attachment = post.attachments?.data?.[0];
    const media = mediaFromAttachment(attachment);
    const text = postWords({ message: post.message, story: post.story, title: attachment?.title, description: attachment?.description });
    return [
      {
        id: post.id,
        message: postLabel({ text, media }),
        createdAt: post.created_time ?? "",
        permalink: post.permalink_url ?? null,
        reactions: typeof post.reactions?.summary?.total_count === "number" ? post.reactions.summary.total_count : null,
        comments: typeof post.comments?.summary?.total_count === "number" ? post.comments.summary.total_count : null,
        shares: typeof post.shares?.count === "number" ? post.shares.count : 0,
        views: null as number | null,
        media,
        previewUrl: previewFromPost({ fullPicture: post.full_picture, imageSrc: attachment?.media?.image?.src }),
        videoUrl: media === "video" ? httpsMediaUrl(attachment?.media?.source) : null,
        targetId: attachment?.target?.id ?? "",
      },
    ];
  });
  const withViews = await attachViews(listed, token);
  return {
    pageName: infoBody.name || page.data.name,
    pictureUrl: pagePictureUrl(infoBody.picture),
    verified: pageBlueVerified(infoBody.verification_status),
    about: typeof infoBody.about === "string" ? infoBody.about : null,
    category: typeof infoBody.category === "string" ? infoBody.category : null,
    followers: typeof infoBody.followers_count === "number" ? infoBody.followers_count : null,
    reach: viewCountFromInsights(pageInsights.body, "page_total_media_view_unique"),
    views: viewCountFromInsights(pageInsights.body, "page_media_view"),
    audience: await readPageAudience(page.data.meta_page_id, token),
    posts: withViews.posts.map((post) => ({
      id: post.id,
      message: post.message,
      createdAt: post.createdAt,
      permalink: post.permalink,
      media: post.media,
      previewUrl: post.previewUrl,
      videoUrl: post.videoUrl,
      reactions: post.reactions,
      comments: post.comments,
      shares: post.shares,
      views: post.views,
    })),
    asOf: new Date().toISOString(),
    note: plainNote(postBody.error?.message ?? infoBody.error?.message ?? null),
  };
}

function plainNote(message: string | null) {
  if (!message) return null;
  if (/pages_read_engagement/i.test(message)) {
    return "This connection can publish, but it cannot read the Page posts yet. Reconnect Facebook and allow reading the Page's posts.";
  }
  return "Facebook did not return the post list.";
}

function emptyFeed(pageName: string, note: string): PageFeed {
  return { pageName, pictureUrl: null, verified: false, about: null, category: null, followers: null, reach: null, views: null, audience: emptyAudience(), posts: [], asOf: new Date().toISOString(), note };
}

async function readPageInfo(pageId: string, token: string) {
  const base = "name,about,category,followers_count";
  const withIdentity = `${base},verification_status,picture.type(large){url,is_silhouette}`;
  const first = await graphGet(pageFieldsUrl(pageId, withIdentity), token);
  if (first.ok) return first;
  return graphGet(pageFieldsUrl(pageId, base), token);
}

function pageFieldsUrl(pageId: string, fields: string) {
  const target = new URL(`https://graph.facebook.com/${version}/${pageId}`);
  target.searchParams.set("fields", fields);
  return target.toString();
}

function emptyAudience(): PageAudience {
  return { countries: [], cities: [], ages: [], locationNote: null, ageNote: null };
}

export async function readPageAudience(pageId: string, token: string): Promise<PageAudience> {
  const countries = await audienceMetric(pageId, token, "page_follows_country", "page_fans_country", countryLabel);
  const cities = await audienceMetric(pageId, token, "page_follows_city", "page_fans_city");
  const ages = await audienceMetric(pageId, token, "page_follows_gender_age", "page_fans_gender_age", ageGenderLabel);
  const blocked = countries.blocked || cities.blocked;
  return {
    countries: countries.groups,
    cities: cities.groups,
    ages: ages.groups,
    locationNote: blocked
      ? "This Facebook login cannot read follower location."
      : countries.groups.length === 0 && cities.groups.length === 0
        ? "Facebook did not return follower location."
        : null,
    ageNote: ages.groups.length > 0 ? null : "Facebook does not return age or gender for Pages.",
  };
}

async function audienceMetric(pageId: string, token: string, metric: string, fallback: string, labelFor?: (key: string) => string) {
  const first = await graphGet(`https://graph.facebook.com/${version}/${pageId}/insights?metric=${metric}&period=day`, token);
  if (insightsPermissionMissing(first.body)) return { groups: [] as AudienceGroup[], blocked: true };
  if (!insightMetricMissing(first.body)) return { groups: audienceGroupsFromInsights(first.body, metric, labelFor), blocked: false };
  const second = await graphGet(`https://graph.facebook.com/${version}/${pageId}/insights?metric=${fallback}&period=day`, token);
  if (insightsPermissionMissing(second.body)) return { groups: [] as AudienceGroup[], blocked: true };
  if (insightMetricMissing(second.body)) return { groups: [] as AudienceGroup[], blocked: false };
  return { groups: audienceGroupsFromInsights(second.body, fallback, labelFor), blocked: false };
}

export async function readPageSummaryPosts(pageId: string, token: string): Promise<{ posts: SummarySourcePost[]; note: string | null; viewsNote: string | null }> {
  const media = "message,story,created_time,full_picture,attachments{media_type,type,title,description,target,media{image{src},source}}";
  const withEngagement = `${media},shares,comments.limit(0).summary(true),reactions.summary(true)`;
  let note = "Facebook did not return the post list.";
  for (const fields of [withEngagement, media]) {
  for (const edge of ["posts", "feed"]) {
    const result = await graphGet(`https://graph.facebook.com/${version}/${pageId}/${edge}?fields=${fields}&limit=15`, token);
    const body = result.body as {
      data?: Array<{
        id?: string;
        message?: string;
        story?: string;
        created_time?: string;
        full_picture?: string;
        shares?: { count?: number };
        reactions?: { summary?: { total_count?: number } };
        comments?: { summary?: { total_count?: number } };
        attachments?: { data?: Array<GraphAttachment> };
      }>;
      error?: { message?: string };
    };
    if (result.ok && Array.isArray(body.data)) {
      const posts = body.data.flatMap((post) => {
        if (!post.id) return [];
        const attachment = post.attachments?.data?.[0];
        return [
          {
            id: post.id,
            message: post.message?.trim() ?? "",
            createdAt: post.created_time ?? "",
            media: mediaFromAttachment(attachment),
            text: postWords({ message: post.message, story: post.story, title: attachment?.title, description: attachment?.description }),
            views: null,
            previewUrl: previewFromPost({ fullPicture: post.full_picture, imageSrc: attachment?.media?.image?.src }),
            reactions: typeof post.reactions?.summary?.total_count === "number" ? post.reactions.summary.total_count : null,
            comments: typeof post.comments?.summary?.total_count === "number" ? post.comments.summary.total_count : null,
            shares: typeof post.shares?.count === "number" ? post.shares.count : null,
            targetId: attachment?.target?.id ?? "",
          },
        ];
      });
      const viewed = await attachViews(posts, token);
      return {
        posts: viewed.posts.map((post) => ({
          id: post.id,
          message: post.message,
          createdAt: post.createdAt,
          media: post.media,
          text: post.text,
          views: post.views,
          previewUrl: post.previewUrl,
          reactions: post.reactions,
          comments: post.comments,
          shares: post.shares,
        })),
        note: null,
        viewsNote: viewed.blocked
          ? "Views unavailable. This Facebook login does not include insights, so no view count is shown."
          : viewed.posts.some((post) => post.views === null)
            ? "Views unavailable. Facebook did not return a view count."
            : null,
      };
    }
    note = plainNote(body.error?.message ?? null) ?? note;
  }
  }
  return { posts: [], note, viewsNote: null };
}

async function attachViews<T extends { id: string; media: PagePostMedia; views: number | null; targetId?: string }>(posts: T[], token: string) {
  let blocked = false;
  const next: T[] = [];
  for (const post of posts) {
    if (blocked) {
      next.push(post);
      continue;
    }
    const result = await graphGet(`https://graph.facebook.com/${version}/${post.id}/insights?metric=post_media_view,post_reactions_by_type_total&period=lifetime`, token);
    if (insightsPermissionMissing(result.body)) {
      blocked = true;
      next.push(post);
      continue;
    }
    const reactions = reactionTotalFromInsights(result.body);
    next.push({
      ...post,
      views: viewCountFromInsights(result.body, "post_media_view"),
      ...("reactions" in post ? { reactions: reactions ?? post.reactions ?? null } : {}),
    });
  }
  return { posts: next, blocked };
}

async function readPosts(pageId: string, token: string) {
  const media = "attachments{media_type,type,title,description,target,media{image{src},source}},full_picture";
  const base = `message,story,created_time,permalink_url,${media},shares`;
  const withComments = `${base},comments.limit(0).summary(true)`;
  for (const fields of [withComments, base]) {
    for (const edge of ["posts", "feed"]) {
      const result = await graphGet(`https://graph.facebook.com/${version}/${pageId}/${edge}?fields=${fields}&limit=15`, token);
      const body = result.body as { data?: unknown; error?: { message?: string } };
      if (result.ok && Array.isArray(body.data)) return result;
    }
  }
  return graphGet(`https://graph.facebook.com/${version}/${pageId}/posts?fields=${base}&limit=15`, token);
}

type GraphAttachment = {
  media_type?: string;
  type?: string;
  title?: string;
  description?: string;
  target?: { id?: string };
  media?: { image?: { src?: string }; source?: string };
};

async function graphGet(url: string, token: string) {
  const target = new URL(url);
  target.searchParams.set("access_token", token);
  const response = await fetch(target, { method: "GET" });
  const body = (await response.json().catch(() => null)) ?? {};
  return { ok: response.ok, body };
}
