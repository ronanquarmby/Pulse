import type { Metadata } from "next";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Mirevana stores an account, a connected Page, and media. Account export and deletion are not available yet.",
};

export default function PrivacyPage() {
  return (
    <PublicPage
      eyebrow="Privacy"
      lede="Page tokens and provider keys stay on the server. This site does not collect a card."
      title="Privacy policy"
    >
      <ul className="pub-points">
        <li>A connected Facebook Page or Threads account stores its secret on the server, not in the browser.</li>
        <li>Disconnect removes the stored Page or Threads secret.</li>
        <li>Account export and deletion are not available yet.</li>
        <li>Billing is off, so this site does not collect a card.</li>
      </ul>
    </PublicPage>
  );
}
