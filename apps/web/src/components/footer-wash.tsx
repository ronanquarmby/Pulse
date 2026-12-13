"use client";

import { useLayoutEffect, useRef } from "react";

export function FooterWash() {
  const surface = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = surface.current;
    const footer = node?.parentElement;
    if (!node || !footer) return;

    const sync = () => {
      const bar = footer.getBoundingClientRect();
      const bumpH = (bar.height * 13) / 40;
      const bumpW = (bar.height * 26) / 40;
      const height = bar.height + bumpH;
      const hills = [...footer.querySelectorAll("a")].map((link) => {
        const box = link.getBoundingClientRect();
        const cx = box.left + box.width / 2 - bar.left;
        return `<ellipse cx="${cx}" cy="${bumpH}" rx="${bumpW / 2}" ry="${bumpH}" fill="white"/>`;
      }).join("");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${bar.width}" height="${height}" viewBox="0 0 ${bar.width} ${height}"><rect x="0" y="${bumpH}" width="${bar.width}" height="${bar.height + 2}" fill="white"/>${hills}</svg>`;
      const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
      node.style.maskImage = mask;
      node.style.setProperty("-webkit-mask-image", mask);
    };

    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(footer);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);

  return <div aria-hidden="true" className="home-footer-surface" ref={surface} />;
}
