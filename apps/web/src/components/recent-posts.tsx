"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@pulse/ui";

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
  const sentinel = useRef<HTMLDivElement>(null);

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
      {posts.slice(0, count).map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {count < posts.length ? <div aria-hidden="true" className="analytics-more" ref={sentinel} /> : null}
    </div>
  );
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
  const posted = postedAt(post.createdAt);
  return (
    <Card className="analytics-post">
      <AnalyticsMedia previewUrl={post.previewUrl} videoUrl={post.videoUrl} views={post.views} />
      <div className="analytics-post-copy">
        <div className="analytics-post-head">
          <span className="analytics-chip">{mediaLabel(post.media)}</span>
          {posted ? <time className="pulse-compact" dateTime={post.createdAt}>{posted}</time> : null}
        </div>
        <p className="analytics-post-text">{post.message}</p>
        <p className="analytics-meta">{engagementLine(post)}</p>
        {post.permalink ? <a className="analytics-open" href={post.permalink}>Open on Facebook</a> : null}
      </div>
    </Card>
  );
}

function engagementLine(post: RecentPost) {
  return [labeledCount(post.reactions, "reaction"), labeledCount(post.comments, "comment"), labeledCount(post.shares, "share")].join(" · ");
}

function labeledCount(value: number | null, label: string) {
  if (value === null) return `${label}s unavailable`;
  return `${value} ${value === 1 ? label : `${label}s`}`;
}

function mediaLabel(media: RecentPost["media"]) {
  if (media === "video") return "Video";
  if (media === "image") return "Image";
  return "Post";
}

function postedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
}
