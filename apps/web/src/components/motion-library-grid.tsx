"use client";

import { useEffect, useRef, useState } from "react";

import type { MotionClip } from "@/content/motion-library";

const PAGE_SIZE = 4;

export function MotionLibraryGrid({ clips, onUse }: { clips: readonly MotionClip[]; onUse?: (clip: MotionClip) => void }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const sentinel = useRef<HTMLDivElement>(null);
  const loadedAt = useRef(0);
  const shown = clips.slice(0, count);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || count >= clips.length) return;
    const root = scrollParent(node);
    if (!root) return;
    const reveal = () => {
      const now = performance.now();
      if (now - loadedAt.current < 400) return;
      if (node.getBoundingClientRect().top > root.getBoundingClientRect().bottom + 80) return;
      loadedAt.current = now;
      setCount((current) => Math.min(clips.length, current + PAGE_SIZE));
    };
    const onScroll = () => {
      if (root.scrollTop < 8) return;
      reveal();
    };
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY < 12) return;
      reveal();
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("wheel", onWheel);
    };
  }, [clips.length, count]);

  return (
    <>
      <div className="video-grid motion-library-grid">
        {shown.map((clip) => (
          <MotionCard clip={clip} key={clip.src} onUse={onUse} />
        ))}
      </div>
      {count < clips.length ? <div aria-hidden="true" className="motion-library-more" ref={sentinel} /> : null}
    </>
  );
}

function MotionCard({ clip, onUse }: { clip: MotionClip; onUse?: (clip: MotionClip) => void }) {
  const card = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const node = card.current;
    if (!node) return;
    const root = scrollParent(node);
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry?.isIntersecting ?? false),
      { root, rootMargin: "160px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <article className="studio-card" onMouseEnter={soloMotion} onMouseLeave={releaseMotion} ref={card}>
      {near ? <video autoPlay loop muted playsInline preload="none" src={clip.src} /> : <span className="motion-library-hold" />}
      <span>
        <strong>{clip.title}</strong>
      </span>
      {onUse ? (
        <button className="video-card-use" onClick={() => onUse(clip)} type="button">
          Use motion
        </button>
      ) : null}
    </article>
  );
}

function soloMotion(event: { currentTarget: HTMLElement }) {
  const card = event.currentTarget;
  const videos = card.parentElement?.querySelectorAll("video") ?? [];
  for (const video of videos) {
    if (!card.contains(video)) {
      video.pause();
      continue;
    }
    video.muted = false;
    video.volume = 1;
    void video.play().catch(() => {
      video.muted = true;
      void video.play().catch(() => undefined);
    });
  }
}

function releaseMotion(event: { currentTarget: HTMLElement; relatedTarget: EventTarget | null }) {
  const next = event.relatedTarget;
  const grid = event.currentTarget.parentElement;
  if (next instanceof Node && grid?.contains(next)) return;
  const videos = grid?.querySelectorAll("video") ?? [];
  for (const video of videos) {
    video.muted = true;
    void video.play().catch(() => undefined);
  }
}

function scrollParent(node: HTMLElement) {
  let current = node.parentElement;
  while (current) {
    const style = getComputedStyle(current);
    if (/(auto|scroll)/.test(style.overflowY)) return current;
    current = current.parentElement;
  }
  return null;
}
