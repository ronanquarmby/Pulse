import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  insightsPermissionMissing,
  httpsMediaUrl,
  ageGenderLabel,
  audienceGroupsFromInsights,
  countryLabel,
  insightMetricMissing,
  mediaFromAttachment,
  previewFromPost,
  pageBlueVerified,
  pageCreateContext,
  pagePictureUrl,
  postPerformanceScore,
  rankPosts,
  resultLine,
  pageToneDecision,
  postLabel,
  postWords,
  storedPageSummary,
  summarizePagePosts,
  summaryIsCurrent,
  reactionTotalFromInsights,
  viewCountFromInsights,
} from "./page-summary";

const migration = readFileSync("supabase/migrations/20261211220000_page_summary.sql", "utf8").toLowerCase();

describe("page summary facts", () => {
  it("keeps topics to hashtags and leaves tone and audience empty", () => {
    const facts = summarizePagePosts([
      {
        id: "newer",
        message: "Parents aged 25-44 ask about #Calls and #local. #Calls",
        text: "Parents aged 25-44 ask about #Calls and #local. #Calls",
        createdAt: "2026-12-15T08:00:00.000Z",
        media: "image",
        views: null,
      },
      {
        id: "older",
        message: "A quiet shop photo",
        text: "A quiet shop photo",
        createdAt: "2026-12-01T08:00:00.000Z",
        media: null,
        views: null,
      },
    ]);
    expect(facts.topics).toEqual(["Calls", "local"]);
    expect(facts.newestPostId).toBe("newer");
    expect(facts.postsPerWeek).toBe(1);
    expect(facts.imageCount).toBe(1);
    expect(facts.videoCount).toBe(0);
    expect(facts.otherCount).toBe(0);
    expect(facts.samples[0]?.text).toContain("#Calls");
    expect("audienceAges" in facts).toBe(false);
    const stored = storedPageSummary(facts);
    expect(stored.tone).toBeNull();
    expect(stored.audienceAges).toBeNull();
    expect(stored.modelCalled).toBe(false);
    expect(stored.reservedCredits).toBe(0);
    expect(facts.samples[0]?.views).toBeNull();
    expect(facts.samples.map((sample) => sample.views)).toEqual([null, null]);
  });

  it("leaves counts and the weekly rate empty when Facebook did not return them", () => {
    const facts = summarizePagePosts([
      { id: "one", message: "Hello", text: "Hello", createdAt: "", media: null, views: null },
      { id: "two", message: "Again", text: "Again", createdAt: "not-a-date", media: null, views: null },
    ]);
    expect(facts.imageCount).toBeNull();
    expect(facts.videoCount).toBeNull();
    expect(facts.otherCount).toBeNull();
    expect(facts.postsPerWeek).toBeNull();
    expect(facts.newestPostAt).toBeNull();
    expect(facts.newestPostId).toBe("one");
  });

  it("does not turn a same-day burst into a weekly rate", () => {
    const facts = summarizePagePosts([
      { id: "a", message: "#shop", text: "#shop", createdAt: "2026-12-11T08:00:00.000Z", media: "video", views: 12 },
      { id: "b", message: "#shop", text: "#shop", createdAt: "2026-12-11T12:00:00.000Z", media: "other", views: null },
    ]);
    expect(facts.postsPerWeek).toBeNull();
    expect(facts.topics).toEqual(["shop"]);
    expect(facts.videoCount).toBe(1);
    expect(facts.otherCount).toBe(1);
    expect(facts.imageCount).toBe(0);
  });

  it("refreshes only when the newest post or the Page changes", () => {
    const facts = summarizePagePosts([{ id: "post-1", message: "", text: "", createdAt: "2026-12-11T08:00:00.000Z", media: "image", views: null }]);
    expect(summaryIsCurrent({ newestPostId: "post-1", metaPageId: "page-1" }, facts, "page-1")).toBe(true);
    expect(summaryIsCurrent({ newestPostId: "post-0", metaPageId: "page-1" }, facts, "page-1")).toBe(false);
    expect(summaryIsCurrent({ newestPostId: "post-1", metaPageId: "page-2" }, facts, "page-1")).toBe(false);
    expect(summaryIsCurrent(null, facts, "page-1")).toBe(false);
  });

  it("refuses a model unless the Page changed, billing is on, and credits are reserved", () => {
    expect(pageToneDecision({ billable: true, changed: false, credits: 10 })).toEqual({ callModel: false, reason: "unchanged" });
    expect(pageToneDecision({ billable: false, changed: true, credits: 10 })).toEqual({ callModel: false, reason: "billable_off" });
    expect(pageToneDecision({ billable: true, changed: true, credits: 0 })).toEqual({ callModel: false, reason: "no_credits" });
    expect(pageToneDecision({ billable: true, changed: true, credits: 1 })).toEqual({ callModel: true });
  });

  it("builds create context from the brand rules and the Page summary", () => {
    const text = pageCreateContext({
      brandTone: "plain",
      voice: "short sentences",
      visualStyle: "daylight photos",
      topics: ["Calls"],
      postsPerWeek: 1,
      imageCount: 2,
      videoCount: 0,
    });
    expect(text).toContain("Brand tone: plain");
    expect(text).toContain("Page hashtags: Calls");
    expect(text).toContain("2 images, 0 videos");
    expect(text).not.toMatch(/audience|aged|18-24/i);
    expect(pageCreateContext({ brandTone: "", voice: " ", visualStyle: "", topics: [], postsPerWeek: null, imageCount: null, videoCount: null })).toBe("");
  });

  it("keeps the Page's own words and leaves a missing view count empty", () => {
    expect(postWords({ story: "Calls Network updated their profile picture.", title: "Calls Network" })).toBe("Calls Network updated their profile picture.");
    expect(postWords({ message: "Open today #local" })).toBe("Open today #local");
    expect(postLabel({ text: "", media: "video" })).toBe("Video with no caption");
    expect(viewCountFromInsights({ data: [{ values: [{ value: 18 }] }] })).toBe(18);
    expect(viewCountFromInsights({ data: [{ name: "page_media_view", values: [{ value: 439 }, { value: 446 }] }] }, "page_media_view")).toBe(446);
    expect(viewCountFromInsights({ data: [] })).toBeNull();
    expect(reactionTotalFromInsights({ data: [{ name: "post_reactions_by_type_total", values: [{ value: { like: 20, love: 1 } }] }] })).toBe(21);
    expect(reactionTotalFromInsights({ data: [{ name: "post_reactions_by_type_total", values: [{ value: {} }] }] })).toBe(0);
    expect(insightsPermissionMissing({ error: { code: 200, message: "(#200) read_insights permission missing" } })).toBe(true);
    expect(insightsPermissionMissing({ data: [] })).toBe(false);
    const text = pageCreateContext({
      brandTone: "",
      voice: "",
      visualStyle: "",
      topics: [],
      postsPerWeek: null,
      imageCount: null,
      videoCount: null,
      lines: ["Calls Network updated their profile picture."],
    });
    expect(text).toContain("Recent posts: Calls Network updated their profile picture.");
    expect(text).not.toMatch(/views|audience|aged/i);
  });

  it("classifies only the media type Facebook returned", () => {
    expect(mediaFromAttachment(undefined)).toBeNull();
    expect(mediaFromAttachment({ media_type: "photo" })).toBe("image");
    expect(mediaFromAttachment({ type: "video_inline" })).toBe("video");
    expect(mediaFromAttachment({ type: "share" })).toBe("other");
  });

  it("keeps a public Page picture and a blue verification only", () => {
    const picture = "https://scontent.xx.fbcdn.net/page.jpg";
    expect(pagePictureUrl({ data: { url: picture, is_silhouette: false } })).toBe(picture);
    expect(pagePictureUrl({ data: { url: "https://example.com/a.jpg?access_token=secret" } })).toBeNull();
    expect(pagePictureUrl(null)).toBeNull();
    expect(pageBlueVerified("blue_verified")).toBe(true);
    expect(pageBlueVerified("gray_verified")).toBe(false);
    expect(pageBlueVerified("not_verified")).toBe(false);
  });

  it("keeps a public picture url and drops a tokenized one", () => {
    const picture = "https://scontent.xx.fbcdn.net/photo.jpg";
    expect(httpsMediaUrl(picture)).toBe(picture);
    expect(httpsMediaUrl("http://scontent.xx.fbcdn.net/photo.jpg")).toBeNull();
    expect(httpsMediaUrl("https://video.xx.fbcdn.net/clip.mp4?access_token=secret")).toBeNull();
    expect(previewFromPost({ imageSrc: picture, fullPicture: "https://example.com/other.jpg" })).toBe(picture);
    expect(previewFromPost({ fullPicture: "https://example.com/other.jpg" })).toBe("https://example.com/other.jpg");
    expect(factsPreview()).toBeNull();
  });

  it("uses the latest follower breakdown and does not invent an empty one", () => {
    const body = { data: [{ name: "page_follows_country", values: [{ value: { US: 2 } }, { value: { ZA: 10, US: 3, GB: 0 } }] }] };
    expect(audienceGroupsFromInsights(body, "page_follows_country", countryLabel)).toEqual([
      { label: "South Africa", count: 10 },
      { label: "United States", count: 3 },
    ]);
    expect(audienceGroupsFromInsights({ data: [] }, "page_follows_city")).toEqual([]);
    expect(ageGenderLabel("F.25-34")).toBe("Women 25-34");
    expect(insightMetricMissing({ error: { code: 100, message: "(#100) invalid metric" } })).toBe(true);
    const text = pageCreateContext({
      brandTone: "plain",
      voice: "",
      visualStyle: "",
      topics: [],
      postsPerWeek: null,
      imageCount: null,
      videoCount: null,
      places: ["South Africa", "Johannesburg"],
    });
    expect(text).toContain("Follower places: South Africa, Johannesburg");
    expect(text).not.toMatch(/audience|aged|18-24/i);
  });

  it("ranks a post people responded to ahead of a quieter post with more views", () => {
    const quiet = { text: "seen", media: "image" as const, views: 496, previewUrl: null, reactions: 21, comments: 1, shares: 0 };
    const active = { text: "shared", media: "image" as const, views: 112, previewUrl: null, reactions: 536, comments: 12, shares: 4 };
    const unknown = { text: "blank", media: null, views: null, previewUrl: null, reactions: null, comments: null, shares: null };
    expect(postPerformanceScore(active)).toBeGreaterThan(postPerformanceScore(quiet) ?? 0);
    expect(postPerformanceScore(unknown)).toBeNull();
    expect(rankPosts([quiet, unknown, active]).map((post) => post.text)).toEqual(["shared", "seen", "blank"]);
    expect(rankPosts([quiet, unknown, active]).slice(0, 10)).toHaveLength(3);
  });

  it("passes real post results into the next generation brief", () => {
    const line = resultLine({ text: "Ready to grow", views: 112, reactions: 536, comments: 12, shares: 4 });
    const text = pageCreateContext({
      brandTone: "plain",
      voice: "",
      visualStyle: "",
      topics: [],
      postsPerWeek: null,
      imageCount: null,
      videoCount: null,
      results: [line],
    });
    expect(line).toContain("536 reactions");
    expect(text).toContain("Latest results:");
    expect(text).toContain("112 views");
    expect(resultLine({ text: "Quiet", views: null, reactions: null, comments: null, shares: null })).toBe("");
  });
});

function factsPreview() {
  return summarizePagePosts([
    { id: "one", message: "Hello", text: "Hello", createdAt: "2026-12-01T00:00:00.000Z", media: "image", views: null },
  ]).samples[0]?.previewUrl ?? null;
}

describe("page summary migration", () => {
  it("stores one row per organization and does not let the browser write it", () => {
    expect(migration).toContain("organization_id uuid primary key");
    expect(migration).toContain("enable row level security");
    expect(migration).toContain("force row level security");
    expect(migration).not.toContain("for insert to authenticated");
    expect(migration).not.toContain("for update to authenticated");
    expect(migration).not.toContain("for delete to authenticated");
    expect(migration).toContain("audience_ages");
    expect(migration).toContain("read_insights");
  });
});
