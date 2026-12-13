import { AriaSection, Tr } from "@/lib/locale";

import { HomeHeroVideo } from "./home-hero-video";
import { HomeThemes } from "./home-themes";
import { ModelStrip } from "./model-strip";
import { FooterWash } from "./footer-wash";
import { PublicHeaderSession } from "./public-header-session";

const hero = {
  alt: "A boat ride playing in the homepage cutout.",
} as const;

export function HomeScreen() {
  return (
    <div className="home-screen">
      <h1 className="pulse-visually-hidden">Mirevana</h1>
      <a className="home-skip" href="#content">
        <Tr text="Skip to content" />
      </a>
      <PublicHeaderSession />
      <div className="home-board" id="content">
        <div className="home-fit">
          <div className="home-stage">
            <AriaSection className="home-hero" label={hero.alt}>
              <div className="home-hero-media">
                <HomeHeroVideo />
              </div>
            </AriaSection>
            <article className="home-statement">
              <p><Tr text="Your social content hub" /></p>
              <p className="home-statement-title">
                <span><Tr text="Create." /> </span>
                <span className="is-blue"><Tr text="Schedule." /> </span>
                <span className="is-blue"><Tr text="Grow." /></span>
              </p>
              <p className="home-statement-note"><Tr text="Automate creation and posting." /></p>
            </article>
          </div>
          <HomeThemes />
        </div>
      </div>
      <ModelStrip />
      <footer className="home-footer">
        <FooterWash />
        <nav aria-label="Company" className="home-footer-company">
          <FooterLink href="/about" icon="about" label="About" />
          <FooterLink href="/pricing" icon="pricing" label="Pricing" />
          <FooterLink href="/team" icon="team" label="Team" />
        </nav>
        <nav aria-label="Site">
          <FooterLink href="/app/studio/image" icon="image" label="Image" />
          <FooterLink href="/app/studio/video" icon="video" label="Video" />
          <FooterLink href="/app/studio/ads" icon="studio" label="Studio" />
          <FooterLink href="/app/studio" icon="features" label="Features" />
          <FooterLink href="/pricing" icon="plans" label="Plans" />
        </nav>
        <div className="home-footer-brand">
          <a href="/">
            <img alt="" src="/mirevana-logo.png" />
            <span>Mirevana</span>
          </a>
          <nav aria-label="Policies">
            <FooterLink href="/privacy" icon="privacy" label="Privacy policy" />
            <FooterLink href="/terms" icon="terms" label="Terms of use" />
            <FooterLink href="/pricing#plan-faq" icon="help" label="Help" />
            <FooterLink href="/contact" icon="contact" label="Contact" />
          </nav>
        </div>
      </footer>
    </div>
  );
}

function FooterLink({ href, icon, label }: { href: string; icon: FooterIconName; label: string }) {
  return (
    <a href={href}>
      <FooterIcon name={icon} />
      <span><Tr text={label} /></span>
    </a>
  );
}

type FooterIconName = "about" | "pricing" | "team" | "image" | "video" | "studio" | "features" | "plans" | "privacy" | "terms" | "help" | "contact";

function FooterIcon({ name }: { name: FooterIconName }) {
  const paths: Record<FooterIconName, string> = {
    about: "M9 16.2a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4ZM9 8.2v4.2M9 5.6h.01",
    pricing: "M3.8 8.2 9 3h5.2v5.2L9.2 13.2 3.8 8.2zM12 6.2h.01",
    team: "M6.9 5.4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0ZM3.2 14.4c.35-1.8 1.4-2.7 2.3-2.7s1.95.9 2.3 2.7M13.6 6.2a1.35 1.35 0 1 1-2.7 0 1.35 1.35 0 0 1 2.7 0M10.3 13.4c.3-1.3 1.1-2 1.95-2s1.65.7 1.95 2",
    image: "M3.4 4.6h11.2v9H3.4zM6.1 11.4l1.8-1.9 2.6 2.7M11.5 7.3h.01",
    video: "M3.4 5.4h7.6v7.4H3.4zM11 8l3.6-1.8v6L11 10.4",
    studio: "M9 2.6 10.5 7 15 8.5 10.5 10 9 14.4 7.5 10 3 8.5 7.5 7Z",
    features: "M3.4 3.4h4.4v4.4H3.4zM10.2 3.4H14.6v4.4h-4.4zM3.4 10.2h4.4v4.4H3.4zM10.2 10.2H14.6v4.4h-4.4z",
    plans: "M4.2 3.4h9.6v11.2H4.2zM6.6 7h5M6.6 9.6h5M6.6 12.2h3.2",
    privacy: "M9 2.4 14.4 4.7v4.3c0 3.3-2.2 5.4-5.4 6.6-3.2-1.2-5.4-3.3-5.4-6.6V4.7Z",
    terms: "M5.2 2.8h5.1l3.3 3.3v9.1H5.2zM10.2 3v3.2h3.2M7.4 9.2h4.2M7.4 11.8h4.2",
    help: "M9 16.2a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4ZM7.3 7.2a1.9 1.9 0 1 1 2.5 1.8c-.5.3-.8.6-.8 1.2M9 12.8h.01",
    contact: "M3.2 5h11.6v8.2H3.2zM3.5 5.4 9 9.6l5.5-4.2",
  };
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 18 18">
      <path d={paths[name]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}
