"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import type { ExploreLook } from "@/content/explore-looks";

const PAGE_SIZE = 8;

export function ExploreBoard({ looks }: { looks: ExploreLook[] }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const sentinel = useRef<HTMLDivElement>(null);
  const shown = looks.slice(0, count);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || count >= looks.length) return;
    const scroller = scrollParent(node);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCount((value) => Math.min(looks.length, value + PAGE_SIZE));
        }
      },
      { root: scroller, rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [count, looks.length]);

  return (
    <div className="explore-board">
      {shown.map((look) => (
        <article className="explore-card" key={look.id}>
          {look.kind === "video" ? (
            <video
              className="explore-media"
              controls
              playsInline
              preload="metadata"
              src={look.src}
              style={{ aspectRatio: `${look.width} / ${look.height}` }}
            />
          ) : (
            <Image
              alt=""
              className="explore-media"
              height={look.height}
              src={look.src}
              style={{ width: "100%", height: "auto" }}
              unoptimized
              width={look.width}
            />
          )}
          <span className="explore-kind">{look.kind === "video" ? "Video" : "Image"}</span>
        </article>
      ))}
      {count < looks.length ? <div aria-hidden="true" className="explore-more" ref={sentinel} /> : null}
    </div>
  );
}

function scrollParent(node: HTMLElement) {
  let current = node.parentElement;
  while (current) {
    const style = getComputedStyle(current);
    if (/(auto|scroll)/.test(style.overflowY) && current.scrollHeight > current.clientHeight + 24) return current;
    current = current.parentElement;
  }
  return null;
}
