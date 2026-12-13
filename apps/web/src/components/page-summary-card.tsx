"use client";

import type { ReactNode } from "react";

import { Card } from "@pulse/ui";

import { useLocale } from "@/lib/locale";
import { postLabel, rankPosts, type AudienceGroup, type PageAudience, type PagePostMedia, type RankedPost } from "@/lib/page-summary";

import { AnalyticsMedia } from "./analytics-media";

export type PageSummaryView = {
  postCount: number;
  imageCount: number | null;
  videoCount: number | null;
  otherCount: number | null;
  postsPerWeek: number | null;
  topics: string[];
  samples: Array<{ text: string; media: PagePostMedia; views: number | null; previewUrl: string | null }>;
  viewsNote: string | null;
  tone: string | null;
  audienceAges: string[] | null;
  modelCalled: boolean;
  refreshedAt: string;
};

export function PageSummaryCard({
  initial,
  audience,
  posts = [],
  brandTone = "",
  brandAudience = "",
  databaseNote = "",
}: {
  initial: PageSummaryView | null;
  audience: PageAudience;
  posts?: RankedPost[];
  brandTone?: string;
  brandAudience?: string;
  databaseNote?: string;
}) {
  const { locale, t } = useLocale();
  const summary = initial;
  const savedAt = summary ? new Date(summary.refreshedAt).toLocaleString(locale === "zh" ? "zh-CN" : locale, { dateStyle: "medium", timeStyle: "short" }) : "";
  return (
    <section aria-labelledby="page-summary" className="analytics-column">
      <div className="analytics-column-head">
        <h2 className="pulse-h3" id="page-summary">{t("Page summary")}</h2>
        <p className="pulse-compact">{t("Top 10 of this Page's own posts, using views, reactions, comments, and shares.")}</p>
      </div>
      <Card className="analytics-summary">
      {summary ? (
        <>
          <dl className="analytics-facts">
            <div>
              <dt>{t("Posts")}</dt>
              <dd>{t("{count} read", { count: summary.postCount })}</dd>
              <div className="analytics-bar" aria-hidden="true"><i style={{ width: "100%" }} /></div>
            </div>
            <div>
              <dt>{t("Pace")}</dt>
              <dd>{summary.postsPerWeek === null ? t("Not enough time to estimate a week") : t("{count} a week", { count: summary.postsPerWeek })}</dd>
              {summary.postsPerWeek === null ? null : (
                <div className="analytics-bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, Math.max(0, summary.postsPerWeek * 100))}%`, animationDelay: "90ms" }} />
                </div>
              )}
            </div>
            <div>
              <dt>{t("Mix")}</dt>
              <dd>{summary.imageCount === null ? t("Type not returned") : `${labeledCount(summary.imageCount, t("image"), t("images"))}, ${labeledCount(summary.videoCount ?? 0, t("video"), t("videos"))}`}</dd>
              {summary.imageCount === null ? null : <MixBar images={summary.imageCount} videos={summary.videoCount ?? 0} />}
            </div>
          </dl>
          <div className="analytics-samples">
            <p className="pulse-eyebrow">{t("Best posts")}</p>
            <p className="analytics-rank-note pulse-compact">{t("The top 10, ordered by views, reactions, comments, and shares. A missing count is left out.")}</p>
            {bestPosts(posts, summary.samples).length === 0 ? <p className="pulse-compact">{t("Facebook did not return the post text.")}</p> : null}
            {bestPosts(posts, summary.samples).map((sample, index) => {
              const label = postLabel(sample);
              const sentence = /[.!?]$/.test(label) ? label : `${label}.`;
              const engagement = engagementLine(sample, t);
              return (
                <article className="analytics-sample" key={`${sample.media ?? "post"}-${sample.views ?? "none"}-${index}`}>
                  <AnalyticsMedia compact previewUrl={sample.previewUrl} views={sample.views} />
                  <div className="analytics-sample-copy">
                    <span className="analytics-chip">{sample.media === "video" ? t("Video") : sample.media === "image" ? t("Image") : t("Post")}</span>
                    <p>{sentence}</p>
                    {engagement ? <p className="analytics-meta">{engagement}</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <p className="pulse-prose">{t("Not saved yet.")}</p>
      )}
      {summary ? <p className="pulse-compact">{t("Saved {time}.", { time: savedAt })}</p> : null}
      {databaseNote ? <p className="pulse-compact">{databaseNote}</p> : null}
      </Card>
      <div className="analytics-voice">
        <VoiceCard icon={<GlobeIcon />} title={t("Countries")}>
          <StatBars empty={audience.locationNote ?? t("Facebook did not return countries.")} groups={audience.countries} />
        </VoiceCard>
        <VoiceCard icon={<PinIcon />} title={t("Cities")}>
          <StatBars empty={audience.countries.length === 0 ? "—" : t("Facebook did not return cities.")} groups={audience.cities} />
        </VoiceCard>
        <VoiceCard icon={<HashIcon />} title={t("Topics")}>
          {summary && summary.topics.length > 0 ? (
            <ul className="analytics-topics">
              {summary.topics.map((topic, index) => <li key={topic} style={{ animationDelay: `${index * 50}ms` }}>#{topic}</li>)}
            </ul>
          ) : (
            <p className="analytics-profile-note">{t("No hashtags on the posts this connection can read.")}</p>
          )}
        </VoiceCard>
        <VoiceCard icon={<ToneIcon />} title={t("Tone")}>
          <p className="analytics-profile-value">{brandTone.trim() || t("Not set")}</p>
          <p className="analytics-profile-note">{brandTone.trim() ? t("From Brand DNA. A model is not called.") : t("Add it in Brand DNA. A model is not called.")}</p>
        </VoiceCard>
        <VoiceCard icon={<PersonIcon />} title={t("Age")}>
          {audience.ages.length > 0 ? <StatBars empty="" groups={audience.ages} /> : <p className="analytics-profile-note">{audience.ageNote ?? t("Facebook does not return age or gender for Pages.")}</p>}
        </VoiceCard>
        {brandAudience.trim() ? (
          <VoiceCard icon={<ToneIcon />} title={t("Brand DNA")}>
            <p className="analytics-profile-note">{brandAudience.trim()}</p>
          </VoiceCard>
        ) : null}
        <p className="analytics-profile-note">{summary?.modelCalled ? t("A model read these posts.") : t("A model was not called. No credits were reserved.")}</p>
      </div>
    </section>
  );
}

function VoiceCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className="analytics-voice-card">
      <h3>
        {icon}
        {title}
      </h3>
      {children}
    </Card>
  );
}

function StatBars({ groups, empty }: { groups: AudienceGroup[]; empty: string }) {
  if (groups.length === 0) return <p className="analytics-profile-note">{empty}</p>;
  const max = Math.max(...groups.map((group) => group.count));
  return (
    <ol className="analytics-bars">
      {groups.map((group, index) => {
        const share = max > 0 ? Math.max(8, Math.round((group.count / max) * 100)) : 0;
        return (
          <li key={group.label}>
            <div className="analytics-bar-label">
              <span>{group.label}</span>
              <strong>{group.count.toLocaleString("en-ZA")}</strong>
            </div>
            <div className="analytics-bar">
              <i style={{ width: `${share}%`, animationDelay: `${index * 70}ms` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function GlobeIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 8h12M8 2c1.8 1.8 1.8 10.2 0 12M8 2c-1.8 1.8-1.8 10.2 0 12" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <path d="M8 14.2S12.2 9.6 12.2 6.6a4.2 4.2 0 1 0-8.4 0c0 3 4.2 7.6 4.2 7.6Z" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="6.5" r="1.4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function HashIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <path d="M6 2.5v11M10 2.5v11M2.5 6h11M2.5 10h11" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ToneIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <path d="M3 3.5h10v6.2H6.2L3 12.2V3.5Z" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <circle cx="8" cy="5" r="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.8 13.2c.7-2.2 2.2-3.2 4.2-3.2s3.5 1 4.2 3.2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function MixBar({ images, videos }: { images: number; videos: number }) {
  const total = images + videos;
  if (total <= 0) return null;
  return (
    <div className="analytics-mix" aria-hidden="true">
      <i className="is-image" style={{ width: `${(images / total) * 100}%` }} />
      <i className="is-video" style={{ width: `${(videos / total) * 100}%`, animationDelay: "140ms" }} />
    </div>
  );
}

function labeledCount(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function bestPosts(posts: RankedPost[], samples: PageSummaryView["samples"]) {
  const ranked = posts.length > 0
    ? rankPosts(posts)
    : rankPosts(samples.map((sample) => ({ ...sample, reactions: null, comments: null, shares: null })));
  return ranked.slice(0, 10);
}

function engagementLine(post: Pick<RankedPost, "reactions" | "comments" | "shares">, t: ReturnType<typeof useLocale>["t"]) {
  if (post.reactions === null && post.comments === null && post.shares === null) return null;
  const reactions = post.reactions === null ? t("{label}s unavailable", { label: t("reactions") }) : t("{count} {label}", { count: post.reactions, label: post.reactions === 1 ? t("reaction") : t("reactions") });
  const comments = post.comments === null ? t("{label}s unavailable", { label: t("comments") }) : t("{count} {label}", { count: post.comments, label: post.comments === 1 ? t("comment") : t("comments") });
  const shares = post.shares === null ? t("{label}s unavailable", { label: t("shares") }) : t("{count} {label}", { count: post.shares, label: post.shares === 1 ? t("share") : t("shares") });
  return `${reactions} · ${comments} · ${shares}`;
}
