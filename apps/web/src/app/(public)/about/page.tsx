import type { Metadata } from "next";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "About",
  description: "Mirevana is a workspace for creating, reviewing, and posting social content. A person approves a post before it can be scheduled or published.",
};

export default function AboutPage() {
  return (
    <PublicPage
      eyebrow="Company"
      lede="Mirevana is a workspace for creating, reviewing, and posting social content."
      title="About"
    >
      <ul className="pub-points">
        <li>A person approves a post before it can be scheduled or published.</li>
        <li>This site does not collect a card. Billing is off.</li>
        <li>Live image and video calls stay off until an operator turns them on.</li>
      </ul>
    </PublicPage>
  );
}
