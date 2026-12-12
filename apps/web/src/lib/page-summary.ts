export type PagePostMedia = "image" | "video" | "other" | null;

export type SummarySourcePost = {
  id: string;
  message: string;
  createdAt: string;
  media: PagePostMedia;
  text: string;
  views: number | null;
  previewUrl?: string | null;
  reactions?: number | null;
  comments?: number | null;
  shares?: number | null;
};

export type PageSample = {
  text: string;
  media: PagePostMedia;
  views: number | null;
  previewUrl: string | null;
};

export type PageSummaryFacts = {
  newestPostId: string | null;
  newestPostAt: string | null;
  postCount: number;
  imageCount: number | null;
  videoCount: number | null;
  otherCount: number | null;
  postsPerWeek: number | null;
  topics: string[];
  samples: PageSample[];
};

export type StoredPageSummary = PageSummaryFacts & {
  tone: null;
  audienceAges: null;
  modelCalled: false;
  reservedCredits: 0;
};

export type PageToneDecision =
  | { callModel: false; reason: "unchanged" | "billable_off" | "no_credits" }
  | { callModel: true };

const dayMs = 86_400_000;

export function postWords(input: { message?: string; story?: string; title?: string; description?: string }) {
  const message = input.message?.trim() ?? "";
  if (message) return message.slice(0, 240);
  const story = input.story?.trim() ?? "";
  if (story) return story.slice(0, 240);
  const title = input.title?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  if (title && description && title.toLowerCase() !== description.toLowerCase()) return `${title}. ${description}`.slice(0, 240);
  return (title || description).slice(0, 240);
}

export function postLabel(post: { text: string; media: PagePostMedia }) {
  if (post.text.trim()) return post.text.trim();
  if (post.media === "video") return "Video with no caption";
  if (post.media === "image") return "Image with no caption";
  return "Post with no caption";
}

function insightRows(body: unknown, metric?: string) {
  if (!body || typeof body !== "object" || !("data" in body) || !Array.isArray(body.data)) return [];
  return body.data.filter((item) => {
    if (!item || typeof item !== "object" || !("values" in item) || !Array.isArray(item.values)) return false;
    if (!metric) return true;
    return "name" in item && item.name === metric;
  });
}

function latestInsightValue(body: unknown, metric?: string) {
  const row = insightRows(body, metric).at(-1) as { values?: unknown[] } | undefined;
  const values = row?.values;
  if (!values || values.length === 0) return null;
  const entry = values.at(-1);
  return entry && typeof entry === "object" && "value" in entry ? entry.value : null;
}

export function viewCountFromInsights(body: unknown, metric?: string) {
  const count = latestInsightValue(body, metric);
  return typeof count === "number" && Number.isFinite(count) ? count : null;
}

export function reactionTotalFromInsights(body: unknown) {
  const count = latestInsightValue(body, "post_reactions_by_type_total");
  if (!count || typeof count !== "object" || Array.isArray(count)) return null;
  const numbers = Object.values(count).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, value) => sum + value, 0);
}

export type AudienceGroup = { label: string; count: number };

export type PageAudience = {
  countries: AudienceGroup[];
  cities: AudienceGroup[];
  ages: AudienceGroup[];
  locationNote: string | null;
  ageNote: string | null;
};

export function audienceGroupsFromInsights(body: unknown, metric: string, labelFor?: (key: string) => string): AudienceGroup[] {
  const value = latestInsightValue(body, metric);
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value)
    .flatMap(([key, count]) => {
      const raw = key.trim();
      if (!raw || typeof count !== "number" || !Number.isFinite(count) || count <= 0) return [];
      return [{ label: labelFor ? labelFor(raw) : raw, count }];
    })
    .sort((left, right) => right.count - left.count)
    .slice(0, 5);
}

export function countryLabel(code: string) {
  if (!/^[A-Za-z]{2}$/.test(code)) return code;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function ageGenderLabel(key: string) {
  const match = /^([MFU])\.(.+)$/.exec(key);
  if (!match?.[1] || !match[2]) return key;
  const who = match[1] === "M" ? "Men" : match[1] === "F" ? "Women" : "People";
  return `${who} ${match[2]}`;
}

export function insightMetricMissing(body: unknown) {
  if (!body || typeof body !== "object" || !("error" in body) || !body.error || typeof body.error !== "object") return false;
  const error = body.error as { code?: number; message?: string };
  return error.code === 100 || /invalid metric/i.test(error.message ?? "");
}

export function insightsPermissionMissing(body: unknown) {
  if (!body || typeof body !== "object" || !("error" in body) || !body.error || typeof body.error !== "object") return false;
  const error = body.error as { code?: number; message?: string };
  return error.code === 200 || /read_insights/i.test(error.message ?? "");
}

export function pagePictureUrl(picture: unknown) {
  if (!picture || typeof picture !== "object" || !("data" in picture)) return null;
  const data = picture.data;
  if (!data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") return null;
  return httpsMediaUrl(data.url);
}

export function pageBlueVerified(status: unknown) {
  return status === "blue_verified";
}

export function httpsMediaUrl(value: string | null | undefined) {
  if (!value || !value.startsWith("https://") || /access_token|token=/i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.searchParams.has("access_token")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export type RankedPost = {
  text: string;
  media: PagePostMedia;
  views: number | null;
  previewUrl: string | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
};

export function postPerformanceScore(post: Pick<RankedPost, "views" | "reactions" | "comments" | "shares">) {
  if (post.views === null && post.reactions === null && post.comments === null && post.shares === null) return null;
  return (post.views ?? 0) + (post.reactions ?? 0) + (post.comments ?? 0) * 8 + (post.shares ?? 0) * 8;
}

export function rankPosts<T extends Pick<RankedPost, "views" | "reactions" | "comments" | "shares">>(posts: T[]) {
  return [...posts].sort((left, right) => {
    const leftScore = postPerformanceScore(left);
    const rightScore = postPerformanceScore(right);
    if (leftScore === null && rightScore === null) return 0;
    if (leftScore === null) return 1;
    if (rightScore === null) return -1;
    if (rightScore !== leftScore) return rightScore - leftScore;
    return (right.views ?? -1) - (left.views ?? -1);
  });
}

export function previewFromPost(input: { fullPicture?: string | null; imageSrc?: string | null }) {
  return httpsMediaUrl(input.imageSrc) ?? httpsMediaUrl(input.fullPicture);
}

export function mediaFromAttachment(value: { media_type?: string; type?: string } | null | undefined): PagePostMedia {
  if (!value) return null;
  const token = `${value.media_type ?? ""} ${value.type ?? ""}`.trim().toLowerCase();
  if (!token) return null;
  if (token.includes("video")) return "video";
  if (token.includes("photo") || token.includes("album") || token.includes("image")) return "image";
  return "other";
}

export function summarizePagePosts(posts: SummarySourcePost[]): PageSummaryFacts {
  const dated = posts.flatMap((post) => {
    const time = Date.parse(post.createdAt);
    return Number.isFinite(time) ? [{ post, time }] : [];
  });
  dated.sort((left, right) => right.time - left.time);
  const newest = dated[0] ?? null;
  const known = posts.filter((post) => post.media !== null);
  const topics: string[] = [];
  const seen = new Set<string>();
  for (const post of posts) {
    for (const match of `${post.message} ${post.text}`.matchAll(/#([A-Za-z0-9_]{2,40})\b/g)) {
      const topic = match[1] ?? "";
      const key = topic.toLowerCase();
      if (!topic || seen.has(key) || topics.length >= 8) continue;
      seen.add(key);
      topics.push(topic);
    }
  }
  return {
    newestPostId: newest?.post.id ?? posts[0]?.id ?? null,
    newestPostAt: newest ? new Date(newest.time).toISOString() : null,
    postCount: posts.length,
    imageCount: known.length === 0 ? null : posts.filter((post) => post.media === "image").length,
    videoCount: known.length === 0 ? null : posts.filter((post) => post.media === "video").length,
    otherCount: known.length === 0 ? null : posts.filter((post) => post.media === "other").length,
    postsPerWeek: weeklyRate(dated.map((item) => item.time)),
    topics,
    samples: posts.slice(0, 15).map((post) => ({
      text: post.text.slice(0, 240),
      media: post.media,
      views: typeof post.views === "number" && Number.isFinite(post.views) ? post.views : null,
      previewUrl: httpsMediaUrl(post.previewUrl),
      reactions: countOrNull(post.reactions),
      comments: countOrNull(post.comments),
      shares: countOrNull(post.shares),
    })),
  };
}

export function summaryIsCurrent(
  saved: { newestPostId: string | null; metaPageId: string } | null,
  facts: PageSummaryFacts,
  metaPageId: string,
) {
  if (!saved || saved.metaPageId !== metaPageId) return false;
  return saved.newestPostId === facts.newestPostId;
}

export function pageToneDecision(input: { billable: boolean; changed: boolean; credits: number }): PageToneDecision {
  if (!input.changed) return { callModel: false, reason: "unchanged" };
  if (!input.billable) return { callModel: false, reason: "billable_off" };
  if (!(input.credits > 0)) return { callModel: false, reason: "no_credits" };
  return { callModel: true };
}

export function storedPageSummary(facts: PageSummaryFacts): StoredPageSummary {
  return {
    ...facts,
    tone: null,
    audienceAges: null,
    modelCalled: false,
    reservedCredits: 0,
  };
}

export function pageCreateContext(input: {
  brandTone: string;
  voice: string;
  visualStyle: string;
  topics: string[];
  postsPerWeek: number | null;
  imageCount: number | null;
  videoCount: number | null;
  lines?: string[];
  places?: string[];
  results?: string[];
}) {
  const parts: string[] = [];
  if (input.brandTone.trim()) parts.push(`Brand tone: ${input.brandTone.trim()}`);
  const places = (input.places ?? []).map((place) => place.trim()).filter(Boolean).slice(0, 4);
  if (places.length > 0) parts.push(`Follower places: ${places.join(", ")}`);
  if (input.voice.trim()) parts.push(`Voice: ${input.voice.trim()}`);
  if (input.visualStyle.trim()) parts.push(`Look: ${input.visualStyle.trim()}`);
  if (input.topics.length > 0) parts.push(`Page hashtags: ${input.topics.join(", ")}`);
  const results = (input.results ?? []).map((line) => line.trim()).filter(Boolean).slice(0, 4);
  if (results.length > 0) parts.push(`Latest results: ${results.join(" | ")}`);
  const lines = (input.lines ?? []).map((line) => line.trim()).filter(Boolean).slice(0, 4);
  if (lines.length > 0) parts.push(`Recent posts: ${lines.join(" | ")}`);
  if (input.postsPerWeek !== null) parts.push(`Recent pace: ${input.postsPerWeek} posts a week from the posts this connection can read`);
  if (input.imageCount !== null || input.videoCount !== null) {
    parts.push(`Recent mix: ${input.imageCount ?? "unknown"} images, ${input.videoCount ?? "unknown"} videos`);
  }
  if (parts.length === 0) return "";
  return `Use the brand rules and this Page's own posts. ${parts.join(". ")}.`.slice(0, 500);
}

export function resultLine(post: Pick<RankedPost, "text" | "views" | "reactions" | "comments" | "shares">) {
  const bits = [
    typeof post.views === "number" ? `${post.views} views` : "",
    typeof post.reactions === "number" ? `${post.reactions} reactions` : "",
    typeof post.comments === "number" ? `${post.comments} comments` : "",
    typeof post.shares === "number" ? `${post.shares} shares` : "",
  ].filter(Boolean);
  if (bits.length === 0) return "";
  const title = post.text.replace(/\s+/g, " ").trim().slice(0, 48);
  return title ? `${title} (${bits.join(", ")})` : bits.join(", ");
}

function countOrNull(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function weeklyRate(times: number[]) {
  if (times.length < 2) return null;
  const ordered = [...times].sort((left, right) => left - right);
  const span = ordered[ordered.length - 1]! - ordered[0]!;
  if (span < dayMs) return null;
  return Math.round((times.length / (span / (7 * dayMs))) * 10) / 10;
}
