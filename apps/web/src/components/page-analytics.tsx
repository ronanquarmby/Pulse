"use client";

import Image from "next/image";
import { Card } from "@pulse/ui";

import type { PageFeed } from "@/lib/page-feed";
import { useLocale } from "@/lib/locale";

import { RefreshAnalytics } from "./analytics-refresh";
import { PageSummaryCard, type PageSummaryView } from "./page-summary-card";
import { RecentPosts } from "./recent-posts";

export function PageAnalytics({
  feed,
  summary,
  brandTone = "",
  brandAudience = "",
  databaseNote = "",
}: {
  feed: PageFeed;
  summary: PageSummaryView | null;
  brandTone?: string;
  brandAudience?: string;
  databaseNote?: string;
}) {
  const { locale, t } = useLocale();
  const captured = new Date(feed.asOf).toLocaleString(locale === "zh" ? "zh-CN" : locale, { dateStyle: "medium", timeStyle: "short" });
  const about = feed.about ?? t("Posts and engagement below come from the connected Page.");
  return (
    <div className="analytics-page">
      <header className="analytics-hero">
        <div className="analytics-hero-top">
          <p className="pulse-eyebrow">{t("Page")}</p>
          <div className="analytics-hero-actions">
            <p className="analytics-read">{t("Read {time}", { time: captured })}</p>
            <RefreshAnalytics />
          </div>
        </div>
        <div className="analytics-identity">
          <PageMark name={feed.pageName} pictureUrl={feed.pictureUrl} />
          <div className="analytics-name">
            <h1 className="pulse-h1">{feed.pageName}</h1>
            {feed.verified ? <VerifiedMark /> : null}
          </div>
        </div>
        <p className="analytics-about">{feed.category ? `${feed.category}. ${about}` : about}</p>
      </header>
      {feed.note ? <p className="analytics-note">{feed.note}</p> : null}
      <section aria-label={t("Page numbers")} className="analytics-stats">
        <Stat detail={feed.followers === null ? t("Facebook did not return a follower count") : t("From the Page")} empty={feed.followers === null} label={t("Followers")} value={feed.followers === null ? t("Unavailable") : String(feed.followers)} />
        <Stat detail={t("This connection can read")} empty={false} label={t("Posts")} value={String(feed.posts.length)} />
        <Stat detail={feed.reach === null ? t("Not returned for this Page") : t("Unique viewers, last 28 days")} empty={feed.reach === null} label={t("Reach")} value={feed.reach === null ? t("Unavailable") : String(feed.reach)} />
        <Stat detail={feed.views === null ? t("Not returned for this Page") : t("Last 28 days")} empty={feed.views === null} label={t("Views")} value={feed.views === null ? t("Unavailable") : String(feed.views)} />
      </section>
      <div className="analytics-board">
        <section aria-labelledby="recent-posts" className="analytics-column">
          <div className="analytics-column-head">
            <h2 className="pulse-h3" id="recent-posts">{t("Recent posts")}</h2>
            <p className="pulse-compact">{t("Four posts first. Scroll to load more. A missing count stays unavailable.")}</p>
          </div>
          {feed.posts.length === 0 && !feed.note ? <Card><p className="pulse-prose">{t("This Page has no posts the connection can read.")}</p></Card> : null}
          <RecentPosts
            key={feed.asOf}
            posts={feed.posts.map((post) => ({
              id: post.id,
              message: post.message,
              createdAt: post.createdAt,
              media: post.media,
              previewUrl: post.previewUrl,
              videoUrl: post.videoUrl,
              views: post.views,
              reactions: post.reactions,
              comments: post.comments,
              shares: post.shares,
              permalink: post.permalink,
            }))}
          />
        </section>
        <PageSummaryCard
          audience={feed.audience}
          brandAudience={brandAudience}
          brandTone={brandTone}
          databaseNote={databaseNote}
          initial={summary}
          posts={feed.posts.map((post) => ({
            text: post.message,
            media: post.media,
            views: post.views,
            previewUrl: post.previewUrl,
            reactions: post.reactions,
            comments: post.comments,
            shares: post.shares,
          }))}
        />
      </div>
    </div>
  );
}

function PageMark({ name, pictureUrl }: { name: string; pictureUrl: string | null }) {
  const letter = name.trim().charAt(0).toUpperCase() || "P";
  return (
    <span className="analytics-avatar">
      {pictureUrl ? (
        <Image alt="" className="analytics-avatar-image" height={88} src={pictureUrl} unoptimized width={88} />
      ) : (
        <span aria-hidden="true">{letter}</span>
      )}
    </span>
  );
}

function VerifiedMark() {
  return (
    <span className="analytics-verified" title="Verified">
      <svg aria-label="Verified" height="18" role="img" viewBox="0 0 16 16" width="18">
        <circle cx="8" cy="8" r="8" fill="currentColor" />
        <path d="M4.7 8.2 6.9 10.3 11.4 5.7" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
      </svg>
    </span>
  );
}

function Stat({ label, value, detail, empty }: { label: string; value: string; detail: string; empty: boolean }) {
  return (
    <Card className="analytics-stat">
      <p className="pulse-eyebrow">{label}</p>
      <p className={empty ? "analytics-stat-value is-empty" : "analytics-stat-value"}>{value}</p>
      <p className="pulse-compact">{detail}</p>
    </Card>
  );
}
