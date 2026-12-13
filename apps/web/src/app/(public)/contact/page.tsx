import type { Metadata } from "next";

import { Button } from "@pulse/ui";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Public support is not open yet. Help on the plans page answers questions about credits and billing.",
};

export default function ContactPage() {
  return (
    <PublicPage
      eyebrow="Contact"
      lede="Public support is not open yet. Help on the plans page answers questions about credits and billing."
      title="Contact"
    >
      <ul className="pub-points">
        <li>This site does not collect a card. Billing is off.</li>
        <li>A person approves a post before it can be scheduled or published.</li>
      </ul>
      <Button href="/pricing#plan-faq" variant="secondary">
        Help
      </Button>
    </PublicPage>
  );
}
