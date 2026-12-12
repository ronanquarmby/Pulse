"use client";

import { useEffect, useRef } from "react";

export function HomeHeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    void video.play().catch(() => undefined);
  }, []);

  return (
    <video
      aria-hidden="true"
      autoPlay
      className="home-hero-video"
      loop
      muted
      playsInline
      preload="auto"
      ref={videoRef}
      src="/home/homepage-hero.mp4"
    />
  );
}
