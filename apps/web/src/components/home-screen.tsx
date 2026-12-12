import { LiquidGlass } from "@/components/ui/liquid-glass";

import { HomeHeroVideo } from "./home-hero-video";
import { ModelStrip } from "./model-strip";
import { PublicHeaderSession } from "./public-header-session";

const glass = {
  aberration: 14,
  bevelDepth: 37,
  frost: 0.4,
  scale: 48,
  tint: 0.12,
} as const;

const hero = {
  alt: "A boat ride playing in the homepage cutout.",
} as const;

export function HomeScreen() {
  return (
    <div className="home-screen">
      <h1 className="pulse-visually-hidden">Mirevana</h1>
      <a className="home-skip" href="#content">
        Skip to content
      </a>
      <PublicHeaderSession />
      <div className="home-board" id="content">
        <div className="home-fit">
          <div className="home-stage">
            <section aria-label={hero.alt} className="home-hero">
              <div className="home-hero-media">
                <HomeHeroVideo />
              </div>
            </section>
            <article className="home-statement">
              <p>Your social content hub</p>
              <p className="home-statement-title">
                <span>Create. </span>
                <span className="is-blue">Schedule. </span>
                <span className="is-blue">Grow.</span>
              </p>
            </article>
          </div>
          <aside aria-label="Mirevana showcase" className="home-themes">
            <article className="home-theme">
              <LiquidGlass {...glass} className="pub-glass home-theme-body" radius={22}>
                <p>Themes</p>
                <h2>Top models</h2>
                <p>Showcase a look with the image and video models this studio is built around.</p>
              </LiquidGlass>
            </article>
            <article className="home-theme">
              <LiquidGlass {...glass} className="pub-glass home-theme-body" radius={22}>
                <p>Packages</p>
                <h2>One engine</h2>
                <p>
                Plans for one Facebook Page. Image and video models stay locked to the one you pick. You approve a
                post before it is scheduled or published.
                </p>
              </LiquidGlass>
            </article>
            <article className="home-theme">
              <LiquidGlass {...glass} className="pub-glass home-theme-body" radius={22}>
                <a className="home-theme-link" href="/explore">
                  <p>Explore</p>
                  <h2>See it live</h2>
                  <p>Open the feed of work other people approve and publish.</p>
                </a>
              </LiquidGlass>
            </article>
          </aside>
        </div>
      </div>
      <ModelStrip />
    </div>
  );
}
