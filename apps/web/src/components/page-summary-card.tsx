"use client";

import { useState, type ReactNode } from "react";

import { Button, Card } from "@pulse/ui";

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
  const [summary, setSummary] = useState(initial);
  const [note, setNote] = useState(databaseNote);
  const [pending, setPending] = useState(false);

  async function refresh() {
    setPending(true);
    const response = await fetch("/api/page-summary", { method: "POST" });
    const body = (await response.json().catch(() => null)) as { message?: string; summary?: PageSummaryView; error?: { message?: string } } | null;
    setPending(false);
    if (body?.summary) setSummary(body.summary);
    setNote(body?.message ?? body?.error?.message ?? "The Page summary could not be saved.");
  }

  const savedAt = summary ? new Date(summary.refreshedAt).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" }) : "";
  return (
    <section aria-labelledby="page-summary" className="analytics-column">
      <div className="analytics-column-head">
        <h2 className="pulse-h3" id="page-summary">Page summary</h2>
        <p className="pulse-compact">Top 10 of this Page&apos;s own posts, using views, reactions, comments, and shares.</p>
      </div>
      <Card className="analytics-summary">
      {summary ? (
        <>
          <dl className="analytics-facts">
            <div>
              <dt>Posts</dt>
              <dd>{summary.postCount} read</dd>
            </div>
            <div>
              <dt>Pace</dt>
              <dd>{summary.postsPerWeek === null ? "Not enough time to estimate a week" : `${summary.postsPerWeek} a week`}</dd>
            </div>
            <div>
              <dt>Mix</dt>
              <dd>{summary.imageCount === null ? "Type not returned" : `${labeledCount(summary.imageCount, "image", "images")}, ${labeledCount(summary.videoCount ?? 0, "video", "videos")}`}</dd>
            </div>
          </dl>
          <div className="analytics-samples">
            <p className="pulse-eyebrow">Best posts</p>
            <p className="analytics-rank-note pulse-compact">The top 10, ordered by views, reactions, comments, and shares. A missing count is left out.</p>
            {bestPosts(posts, summary.samples).length === 0 ? <p className="pulse-compact">Facebook did not return the post text.</p> : null}
            {bestPosts(posts, summary.samples).map((sample, index) => {
              const label = postLabel(sample);
              const sentence = /[.!?]$/.test(label) ? label : `${label}.`;
              const engagement = engagementLine(sample);
              return (
                <article className="analytics-sample" key={`${sample.media ?? "post"}-${sample.views ?? "none"}-${index}`}>
                  <AnalyticsMedia compact previewUrl={sample.previewUrl} views={sample.views} />
                  <div className="analytics-sample-copy">
                    <span className="analytics-chip">{sample.media === "video" ? "Video" : sample.media === "image" ? "Image" : "Post"}</span>
                    <p>{sentence}</p>
                    {engagement ? <p className="analytics-meta">{engagement}</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
          <p className="analytics-note">{summary.viewsNote ?? "Facebook returned a view count for every post above."}</p>
        </>
      ) : (
        <p className="pulse-prose">Not saved yet.</p>
      )}
      <Button className="analytics-save" disabled={pending} onClick={() => void refresh()} type="button">
        {pending ? "Saving" : "Save Page summary"}
      </Button>
      {summary ? <p className="pulse-compact">Saved {savedAt}.</p> : null}
      {note ? <p className="pulse-compact">{note}</p> : null}
      </Card>
      <Card className="analytics-profile">
        <h3 className="analytics-profile-title">Followers and voice</h3>
        <div className="analytics-profile-split">
          <ProfileBlock icon={<GlobeIcon />} title="Countries">
            <PlaceList empty={audience.locationNote ?? "Facebook did not return countries."} groups={audience.countries} />
          </ProfileBlock>
          <ProfileBlock icon={<PinIcon />} title="Cities">
            <PlaceList empty={audience.countries.length === 0 ? "—" : "Facebook did not return cities."} groups={audience.cities} />
          </ProfileBlock>
        </div>
        <ProfileBlock icon={<HashIcon />} title="Topics">
          {summary && summary.topics.length > 0 ? (
            <ul className="analytics-topics">
              {summary.topics.map((topic) => <li key={topic}>#{topic}</li>)}
            </ul>
          ) : (
            <p className="analytics-profile-note">No hashtags on the posts this connection can read.</p>
          )}
        </ProfileBlock>
        <div className="analytics-profile-split">
          <ProfileBlock icon={<ToneIcon />} title="Tone">
            <p className="analytics-profile-value">{brandTone.trim() || "Not set"}</p>
            <p className="analytics-profile-note">{brandTone.trim() ? "From Brand DNA. A model is not called." : "Add it in Brand DNA. A model is not called."}</p>
          </ProfileBlock>
          <ProfileBlock icon={<PersonIcon />} title="Age">
            {audience.ages.length > 0 ? <PlaceList empty="" groups={audience.ages} /> : <p className="analytics-profile-note">{audience.ageNote ?? "Facebook does not return age or gender for Pages."}</p>}
          </ProfileBlock>
        </div>
        {brandAudience.trim() ? (
          <ProfileBlock icon={<ToneIcon />} title="Brand DNA">
            <p className="analytics-profile-note">{brandAudience.trim()}</p>
          </ProfileBlock>
        ) : null}
        <p className="analytics-profile-note">{summary?.modelCalled ? "A model read these posts." : "A model was not called. No credits were reserved."}</p>
      </Card>
    </section>
  );
}

function ProfileBlock({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="analytics-profile-block">
      <h4>
        {icon}
        {title}
      </h4>
      {children}
    </div>
  );
}

function PlaceList({ groups, empty }: { groups: AudienceGroup[]; empty: string }) {
  if (groups.length === 0) return <p className="analytics-profile-note">{empty}</p>;
  return (
    <ol className="analytics-places">
      {groups.map((group) => (
        <li key={group.label}>
          <span>{group.label}</span>
          <strong>{group.count.toLocaleString("en-ZA")}</strong>
        </li>
      ))}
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

function labeledCount(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function bestPosts(posts: RankedPost[], samples: PageSummaryView["samples"]) {
  const ranked = posts.length > 0
    ? rankPosts(posts)
    : rankPosts(samples.map((sample) => ({ ...sample, reactions: null, comments: null, shares: null })));
  return ranked.slice(0, 10);
}

function engagementLine(post: Pick<RankedPost, "reactions" | "comments" | "shares">) {
  if (post.reactions === null && post.comments === null && post.shares === null) return null;
  const reactions = post.reactions === null ? "reactions unavailable" : `${post.reactions} ${post.reactions === 1 ? "reaction" : "reactions"}`;
  const comments = post.comments === null ? "comments unavailable" : `${post.comments} ${post.comments === 1 ? "comment" : "comments"}`;
  const shares = post.shares === null ? "shares unavailable" : `${post.shares} ${post.shares === 1 ? "share" : "shares"}`;
  return `${reactions} · ${comments} · ${shares}`;
}
