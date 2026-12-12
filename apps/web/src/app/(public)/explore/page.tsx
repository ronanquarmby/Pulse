import type { Metadata } from "next";

import { ExploreBoard } from "@/components/explore-board";
import { PublicHeaderSession } from "@/components/public-header-session";
import { exploreLooks } from "@/content/explore-looks";

export const metadata: Metadata = {
  title: "Explore",
  description: "Use these images and videos as references for motion transfer.",
};

export default function ExplorePage() {
  return (
    <div className="pub-page">
      <PublicHeaderSession />
      <main className="pub-page-main explore-main">
        <header className="explore-head">
          <h1 className="pulse-h1">Explore</h1>
          <p className="explore-lede">Use these images and videos as references for motion transfer.</p>
        </header>
        <ExploreBoard looks={exploreLooks} />
      </main>
    </div>
  );
}
