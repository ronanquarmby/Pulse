"use client";

import { useEffect, useRef, useState } from "react";

import { useLocale } from "@/lib/locale";

import { AnalyticsMedia } from "./analytics-media";

export type RecentPost = {
  id: string;
  message: string;
  createdAt: string;
  media: "image" | "video" | "other" | null;
  previewUrl: string | null;
  videoUrl: string | null;
  views: number | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
  permalink: string | null;
};

const PAGE_SIZE = 4;

export function RecentPosts({ posts }: { posts: RecentPost[] }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const columns = useColumnCount();
  const sentinel = useRef<HTMLDivElement>(null);
  const visible = posts.slice(0, count);
  const lanes = Array.from({ length: columns }, () => [] as RecentPost[]);
  visible.forEach((post, index) => {
    lanes[index % columns]?.push(post);
  });

  useEffect(() => {
    const node = sentinel.current;
    if (!node || count >= posts.length) return;
    const scroller = scrollParent(node);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCount((value) => Math.min(posts.length, value + PAGE_SIZE));
        }
      },
      { root: scroller, rootMargin: "160px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [count, posts.length]);

  return (
    <div className="analytics-posts">
      {lanes.map((lane, index) => (
        <div className="analytics-post-column" key={index}>
          {lane.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ))}
      {count < posts.length ? <div aria-hidden="true" className="analytics-more" ref={sentinel} /> : null}
    </div>
  );
}

function useColumnCount() {
  const [columns, setColumns] = useState(2);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 720px)");
    const apply = () => setColumns(query.matches ? 2 : 1);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return columns;
}

function scrollParent(node: HTMLElement) {
  let current = node.parentElement;
  while (current) {
    const style = getComputedStyle(current);
    const scrolls = /(auto|scroll)/.test(style.overflowY) && current.scrollHeight > current.clientHeight + 24;
    if (scrolls) return current;
    current = current.parentElement;
  }
  return null;
}

function PostCard({ post }: { post: RecentPost }) {
  const { t } = useLocale();
  const posted = postedAt(post.createdAt);
  const hasMedia = Boolean(post.previewUrl || post.videoUrl);
  return (
    <article className={hasMedia ? "analytics-post" : "analytics-post is-empty"}>
      <AnalyticsMedia previewUrl={post.previewUrl} videoUrl={post.videoUrl} views={post.views} />
      <div className="analytics-post-overlay">
        <div className="analytics-post-head">
          <span className="analytics-chip">{mediaLabel(post.media, t)}</span>
          {posted ? <time dateTime={post.createdAt}>{posted}</time> : null}
        </div>
        <p className="analytics-post-text">{post.message}</p>
        <p className="analytics-meta">{engagementLine(post, t)}</p>
        {post.permalink ? <a className="analytics-open" href={post.permalink}>{t("Open on Facebook")}</a> : null}
      </div>
    </article>
  );
}

function engagementLine(post: RecentPost, t: ReturnType<typeof useLocale>["t"]) {
  return [countLabel(post.reactions, "reaction", "reactions", t), countLabel(post.comments, "comment", "comments", t), countLabel(post.shares, "share", "shares", t)].join(" · ");
}

function countLabel(value: number | null, singular: string, plural: string, t: ReturnType<typeof useLocale>["t"]) {
  if (value === null) return t("{label}s unavailable", { label: t(plural) });
  return t("{count} {label}", { count: value, label: value === 1 ? t(singular) : t(plural) });
}

function mediaLabel(media: RecentPost["media"], t: ReturnType<typeof useLocale>["t"]) {
  if (media === "video") return t("Video");
  if (media === "image") return t("Image");
  return t("Post");
}

function postedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
}
