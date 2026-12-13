import type { Metadata } from "next";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Team",
  description: "A public team list is not published yet. Mirevana is a workspace for one person or a small team.",
};

export default function TeamPage() {
  return (
    <PublicPage
      eyebrow="Company"
      lede="A public team list is not published yet."
      title="Team"
    >
      <ul className="pub-points">
        <li>Mirevana is a workspace for one person or a small team working on one brand.</li>
        <li>A person approves a post before it can be scheduled or published.</li>
      </ul>
    </PublicPage>
  );
}
