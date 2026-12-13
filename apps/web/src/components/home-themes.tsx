"use client";

import { LiquidGlass } from "@/components/ui/liquid-glass";
import { ThemeCardVideo } from "@/components/home-hero-video";
import { AriaAside, useLocale } from "@/lib/locale";

const glass = {
  aberration: 14,
  bevelDepth: 37,
  frost: 0.4,
  scale: 48,
  tint: 0.12,
} as const;

const themes = [
  { title: "Image", href: "/app/studio/image", image: "/home/theme-image.jpg", focus: "center" },
  { title: "Video", href: "/app/studio/video", video: "/home/create-video.mp4", focus: "center" },
  { title: "Character", href: "/app/studio/character", video: "/home/create-character.mp4", focus: "center" },
] as const;

export function HomeThemes() {
  const { t } = useLocale();
  return (
    <AriaAside className="home-themes" label="Mirevana showcase">
      {themes.map((theme) => (
        <article className="home-theme" key={theme.title}>
          <a aria-label={t(theme.title === "Image" ? "Create image" : theme.title === "Video" ? "Create video" : "Create character")} href={theme.href}>
            <LiquidGlass {...glass} className="pub-glass home-theme-body" radius={22}>
              <ThemeStill focus={theme.focus} image={"image" in theme ? theme.image : undefined} video={"video" in theme ? theme.video : undefined} />
              <div className="home-theme-link">
                <h2>{t(theme.title)}</h2>
              </div>
            </LiquidGlass>
          </a>
        </article>
      ))}
    </AriaAside>
  );
}

function ThemeStill({ image, video, focus }: { image?: string; video?: string; focus?: string }) {
  if (!image && !video) return null;
  return (
    <div className="home-theme-still">
      {video ? <ThemeCardVideo focus={focus} src={video} /> : <img alt="" src={image} style={{ objectPosition: focus }} />}
    </div>
  );
}
