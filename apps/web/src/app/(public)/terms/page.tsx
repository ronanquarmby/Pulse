import type { Metadata } from "next";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Public signup is not open. A person approves a post before it can be scheduled or published.",
};

export default function TermsPage() {
  return (
    <PublicPage
      eyebrow="Terms"
      lede="Public signup is not open. A person approves a post before it can be scheduled or published."
      title="Terms of use"
    >
      <ul className="pub-points">
        <li>This site does not collect a card. Billing is off.</li>
        <li>Plan buttons do not charge a card.</li>
        <li>A person approves a post before it can be scheduled or published.</li>
        <li>Live image and video calls stay off until an operator turns them on.</li>
      </ul>
    </PublicPage>
  );
}
